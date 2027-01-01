#!/usr/bin/env bash
# Prueba de la migración docs/AOGD/sql/conciliacion_sku_v1.sql contra un PostgreSQL REAL y LOCAL (nunca Supabase).
# Uso: PGHOST=<socket|host> PGPORT=<puerto> PGUSER=<superusuario> bash conciliacion-sku-pg.sh
# Crea una base temporal con un esquema «auth» simulado y usuarios sintéticos; la destruye al terminar. No usa datos reales.
set -u
AQUI="$(cd "$(dirname "$0")" && pwd)"; SQL="$AQUI/../../../../docs/AOGD/sql"
DB="conc_prueba_$$"; ok=0; mal=0
S() { psql -X -q -At -v ON_ERROR_STOP=1 -d "$DB" "$@" 2>&1; }
psql -X -q -d postgres -c "create database $DB" >/dev/null || { echo "No se pudo crear la base temporal"; exit 2; }
trap 'psql -X -q -d postgres -c "drop database if exists $DB" >/dev/null 2>&1' EXIT
S >/dev/null <<'E'
do $$ begin if not exists (select 1 from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; if not exists (select 1 from pg_roles where rolname='anon') then create role anon nologin; end if; end $$;
create schema auth; create table auth.users (id uuid primary key, is_anonymous boolean not null default false);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claims', true)::jsonb ->> 'sub','')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims', true),'')::jsonb,'{}'::jsonb) $$;
grant usage on schema auth, public to authenticated, anon; grant execute on function auth.uid(), auth.jwt() to authenticated, anon;
insert into auth.users values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c'),('00000000-0000-0000-0000-00000000000d'),('00000000-0000-0000-0000-00000000000e');
insert into auth.users values ('00000000-0000-0000-0000-00000000000f', true);
E
S -f "$SQL/conciliacion_sku_v1.sql" >/dev/null || { echo "La migración no se aplicó"; exit 2; }
A=00000000-0000-0000-0000-00000000000a; B=00000000-0000-0000-0000-00000000000b; C=00000000-0000-0000-0000-00000000000c; D=00000000-0000-0000-0000-00000000000d; X=00000000-0000-0000-0000-00000000000e; F=00000000-0000-0000-0000-00000000000f
S -c "insert into public.conciliacion_operador (user_id, rol) values ('$A','aplica'),('$B','consulta'),('$D','admin')" >/dev/null
# como(uid, anonima, sql...): ejecuta como el rol «authenticated» con claims simulados
como() { local u="$1" an="$2"; shift 2; S -c "set role authenticated; select set_config('request.jwt.claims', '{\"sub\":\"$u\",\"is_anonymous\":$an}', false);" -c "$*" | tail -n +2; }
chk() { if [ "$2" = "$3" ]; then ok=$((ok+1)); echo "  ✓ $1"; else mal=$((mal+1)); echo "  ✗ $1 (esperado «$3», obtenido «$2»)"; fi; }
contiene() { if printf '%s' "$2" | grep -q "$3"; then ok=$((ok+1)); echo "  ✓ $1"; else mal=$((mal+1)); echo "  ✗ $1 (no contiene «$3»: $2)"; fi; }
FILA() { printf '{"registro_id":"%s","sku_original":"%s","nombre":"%s","sku_maestro":"%s","version_esperada":%s,"sobrescribir":%s}' "$1" "$2" "$3" "$4" "${5:-0}" "${6:-false}"; }
AP() { como "$1" "${5:-false}" "select public.conciliacion_aplicar('$2','$3','h1','cat-1','[$4]'::jsonb)"; }

echo "== Identidad y permisos"
contiene "anónima con rol registrado no aplica" "$(AP $A clave-anon-001 'motivo valido' "$(FILA r1 7.5E+12 'PROD A' 0075012345678)" true)" "sin_permiso"
contiene "usuario no registrado no aplica" "$(AP $X clave-noreg-01 'motivo valido' "$(FILA r1 7.5E+12 'PROD A' 0075012345678)")" "sin_permiso"
contiene "rol consulta no aplica" "$(AP $B clave-cons-001 'motivo valido' "$(FILA r1 7.5E+12 'PROD A' 0075012345678)")" "sin_permiso"
contiene "el rol prepara ya no existe" "$(S -c "insert into public.conciliacion_operador (user_id,rol) values ('$C','prepara')")" "violates check constraint"
contiene "escritura directa denegada" "$(como $A false "insert into public.conciliacion_equivalencia (registro_id,version,sku_original,nombre,sku_maestro,estado,operacion_id) values ('x',1,'a','b','c','activa',gen_random_uuid())")" "permission denied"
contiene "no puede darse de alta como admin" "$(como $A false "insert into public.conciliacion_operador (user_id,rol) values ('$A','admin')")" "permission denied"
contiene "sin motivo no aplica" "$(AP $A clave-sinmot-1 '  ' "$(FILA r1 7.5E+12 'PROD A' 0075012345678)")" "motivo_requerido"

echo "== Aplicación, ceros iniciales e idempotencia"
R1="$(AP $A clave-lote-0001 'Corrección acordada con Comercial' "$(FILA r1 7.5E+12 'PROD A' 0075012345678),$(FILA r2 8.1E+12 'PROD B' 8100000000017)")"
contiene "aplica 2 filas" "$R1" '"aplicadas": 2'
chk "SKU maestro con ceros iniciales se conserva como texto" "$(S -c "select sku_maestro from public.conciliacion_equivalencia where registro_id='r1'")" "0075012345678"
R2="$(AP $A clave-lote-0001 'Corrección acordada con Comercial' "$(FILA r1 7.5E+12 'PROD A' 0075012345678)")"
contiene "repetir la misma clave devuelve la operación original" "$R2" '"repetida": true'
chk "la repetición no duplica equivalencias" "$(S -c "select count(*) from public.conciliacion_equivalencia")" "2"
chk "auditoría: una fila por fila aplicada + la operación" "$(S -c "select count(*) from public.conciliacion_auditoria")" "3"

echo "== Cambios concurrentes, sobrescritura y reintento"
contiene "archivo obsoleto (versión esperada ≠ vigente) se rechaza" "$(AP $A clave-lote-0002 'Reintento con archivo viejo' "$(FILA r1 7.5E+12 'PROD A' 0075099999999 0)")" "obsoleta"
contiene "sobrescribir sin marca se rechaza" "$(AP $A clave-lote-0003 'Cambio sin marcar' "$(FILA r1 7.5E+12 'PROD A' 0075099999999 1 false)")" "ya_corregida"
contiene "mismo maestro = sin cambios" "$(AP $A clave-lote-0004 'Reintento idéntico' "$(FILA r1 7.5E+12 'PROD A' 0075012345678 1)")" '"sin_cambios": 1'
contiene "sobrescribir con marca y versión correcta aplica" "$(AP $A clave-lote-0005 'Corrección explícita' "$(FILA r1 7.5E+12 'PROD A' 0075099999999 1 true)")" '"aplicadas": 1'
chk "queda una sola activa por registro" "$(S -c "select count(*) from public.conciliacion_equivalencia where registro_id='r1' and estado='activa'")" "1"
chk "la anterior quedó reemplazada, no borrada" "$(S -c "select estado from public.conciliacion_equivalencia where registro_id='r1' and version=1")" "reemplazada"
R6="$(AP $A clave-lote-0006 'Lote mixto' "$(FILA r1 7.5E+12 'PROD A' 0075099999999 2),$(FILA r3 9.9E+12 'PROD C' 9900000000019),$(FILA r4 '' 'PROD D' 123)")"
contiene "lote mixto: aplica la válida" "$R6" '"aplicadas": 1'
contiene "lote mixto: reporta la inválida" "$R6" 'fila_incompleta'
chk "reintentar lo fallido no repite lo aplicado" "$(AP $A clave-lote-0007 'Reintento de fallidas' "$(FILA r3 9.9E+12 'PROD C' 9900000000019 1)" | grep -o '"sin_cambios": 1')" '"sin_cambios": 1'

echo "== Concurrencia real (dos sesiones a la vez sobre el mismo registro)"
( como $A false "select public.conciliacion_aplicar('clave-conc-0001','Carrera A','h','c','[$(FILA rc 1E+12 'PROD Z' 1000000000001)]'::jsonb)" > /tmp/conc_a_$$ ) &
( como $D false "select public.conciliacion_aplicar('clave-conc-0002','Carrera B','h','c','[$(FILA rc 1E+12 'PROD Z' 1000000000002)]'::jsonb)" > /tmp/conc_b_$$ ) &
wait
chk "exactamente una activa tras la carrera" "$(S -c "select count(*) from public.conciliacion_equivalencia where registro_id='rc' and estado='activa'")" "1"
chk "una gana y la otra queda obsoleta" "$(cat /tmp/conc_a_$$ /tmp/conc_b_$$ | grep -c 'obsoleta')" "1"
rm -f /tmp/conc_a_$$ /tmp/conc_b_$$

echo "== Reversión y auditoría inmutable"
OP="$(S -c "select operacion_id from public.conciliacion_auditoria where registro_id='r3' and evento='fila_aplicada'")"
contiene "revertir sin permiso se niega" "$(como $B false "select public.conciliacion_revertir('$OP','Prueba de reversión')")" "sin_permiso"
contiene "revertir con permiso" "$(como $D false "select public.conciliacion_revertir('$OP','Prueba de reversión')")" '"revertidas": 1'
chk "r3 queda sin corrección vigente" "$(S -c "select count(*) from public.conciliacion_equivalencia where registro_id='r3' and estado='activa'")" "0"
chk "r1 vuelve a su versión anterior (2)" "$(S -c "select version from public.conciliacion_equivalencia where registro_id='r1' and estado='activa'")" "2"
contiene "revertir dos veces no repite" "$(como $D false "select public.conciliacion_revertir('$OP','Segunda vez')")" '"repetida": true'
contiene "revertir una operación con cambios posteriores se bloquea" "$(como $D false "select public.conciliacion_revertir((select operacion_id from public.conciliacion_equivalencia where registro_id='r1' and version=1),'Prueba de bloqueo')")" "reversion_bloqueada"
contiene "la auditoría no se puede editar" "$(S -c "update public.conciliacion_auditoria set detalle='x'")" "es de solo agregar"
contiene "la auditoría no se puede borrar" "$(S -c "delete from public.conciliacion_auditoria")" "es de solo agregar"

echo "== Altas y bajas de operadores"
OPA() { como "$1" "${5:-false}" "select public.conciliacion_operador_alta('$2','$3','$4')"; }
contiene "aplica no da de alta" "$(OPA $A $C aplica 'alta de prueba')" "sin_permiso"
contiene "consulta no da de alta" "$(OPA $B $C aplica 'alta de prueba')" "sin_permiso"
contiene "admin con sesión anónima no da de alta" "$(OPA $D $C aplica 'alta de prueba' true)" "sin_permiso"
contiene "alta sin motivo se rechaza" "$(OPA $D $C aplica '  ')" "motivo_requerido"
contiene "rol inválido (prepara) se rechaza" "$(OPA $D $C prepara 'alta de prueba')" "rol_invalido"
contiene "admin no cambia su propio rol" "$(OPA $D $D consulta 'alta de prueba')" "no_puede_cambiar_su_propio_rol"
contiene "no se da de alta a una cuenta anónima" "$(OPA $D $F aplica 'alta de prueba')" "usuario_invalido"
contiene "no se da de alta a un usuario inexistente" "$(OPA $D 00000000-0000-0000-0000-0000000000ff aplica 'alta de prueba')" "usuario_invalido"
contiene "admin da de alta a un operador" "$(OPA $D $C aplica 'Alta aprobada por Gerencia')" '"rol": "aplica"'
contiene "el operador nuevo ya puede aplicar" "$(AP $C clave-nuevo-001 'motivo valido' "$(FILA rn1 2E+12 'PROD N' 2000000000004)")" '"aplicadas": 1'
contiene "admin da de baja a un operador" "$(como $D false "select public.conciliacion_operador_baja('$C','Baja por cambio de área')")" '"activo": false'
contiene "operador dado de baja ya no aplica" "$(AP $C clave-baja-0001 'motivo valido' "$(FILA rn2 3E+12 'PROD M' 3000000000003)")" "sin_permiso"
contiene "admin no se da de baja a sí mismo" "$(como $D false "select public.conciliacion_operador_baja('$D','Baja de prueba')")" "no_puede_cambiar_su_propio_rol"
contiene "aplica no da de baja" "$(como $A false "select public.conciliacion_operador_baja('$C','Baja de prueba')")" "sin_permiso"
chk "alta y baja quedan en la auditoría" "$(S -c "select count(*) from public.conciliacion_auditoria where evento in ('operador_alta','operador_baja')")" "2"
chk "admin ve la lista de operadores" "$(como $D false "select count(*) from public.conciliacion_operador" | head -1 | grep -c '^[3-9]')" "1"
chk "aplica solo se ve a sí mismo en operadores" "$(como $A false "select count(*) from public.conciliacion_operador")" "1"

echo "== Lectura por rol"
chk "consulta puede leer equivalencias" "$(como $B false "select count(*) from public.conciliacion_equivalencia" | head -1 | grep -c '^[1-9]')" "1"
chk "usuario no registrado no ve nada" "$(como $X false "select count(*) from public.conciliacion_equivalencia")" "0"
chk "anónima no ve nada" "$(como $A true "select count(*) from public.conciliacion_equivalencia")" "0"

echo "== Reversión de la migración"
S -f "$SQL/conciliacion_sku_v1_rollback.sql" >/dev/null && chk "rollback elimina todo" "$(S -c "select count(*) from pg_tables where tablename like 'conciliacion%'")" "0"

echo "$ok de $((ok+mal)) verificaciones pasaron"; [ "$mal" -eq 0 ]
