import json, sys, collections
# (code, nombre, formalidad, abrigo 0-3, volumen, longitud, tags)
A,R,W=("AJUSTADO","REGULAR","AMPLIO")
C,M,L=("CORTA","MEDIA","LARGA")
N=None
data={
"TOP":[
("DRESS_SHIRT","Camisa de vestir",4,0,R,M,[]),
("OXFORD_SHIRT","Camisa Oxford",3,0,R,M,[]),
("CASUAL_SHIRT","Camisa casual",2,0,R,M,[]),
("LINEN_SHIRT","Camisa de lino",3,0,R,M,["light_fabric"]),
("DENIM_SHIRT","Camisa de mezclilla",2,1,R,M,[]),
("POLO","Polo",2,0,R,M,[]),
("HENLEY","Henley",2,0,R,M,[]),
("TSHIRT","Playera",2,0,R,M,[]),
("GRAPHIC_TSHIRT","Playera gráfica",1,0,R,M,["graphic"]),
("SPORT_TSHIRT","Playera deportiva",1,0,R,M,["sporty"]),
("TANK","Camiseta sin mangas",1,0,R,M,["sleeveless"]),
("BLOUSE","Blusa",3,0,R,M,[]),
("DRESSY_BLOUSE","Blusa elegante",4,0,R,M,[]),
("TOP_CROP","Top",2,0,A,C,[]),
("BODYSUIT","Body",3,0,A,M,[]),
("SWEATER_CREW","Suéter cuello redondo",3,2,R,M,["knit"]),
("SWEATER_TURTLE","Suéter cuello alto",3,2,A,M,["knit"]),
("SWEATER_THIN","Suéter ligero",3,1,R,M,["knit"]),
("CARDIGAN","Cárdigan",3,1,R,M,["knit","layer_light"]),
("HOODIE","Sudadera con capucha",1,2,W,M,["sporty_casual"]),
("SWEATSHIRT","Sudadera sin capucha",2,2,W,M,["sporty_casual"]),
("VEST_DRESS","Chaleco de vestir",4,0,A,M,["layer_light"]),
("VEST_KNIT","Chaleco de punto",3,1,R,M,["knit","layer_light"]),
],
"BOTTOM":[
("JEANS","Jeans",2,1,R,L,["denim"]),
("JEANS_DARK","Jeans oscuros",3,1,R,L,["denim","dark_denim"]),
("JEANS_SLIM","Jeans slim",2,1,A,L,["denim"]),
("DRESS_PANTS","Pantalón de vestir",4,1,R,L,[]),
("CHINOS","Chinos",3,1,R,L,[]),
("CASUAL_PANTS","Pantalón casual",2,1,R,L,[]),
("LINEN_PANTS","Pantalón de lino",3,0,R,L,["light_fabric"]),
("PALAZZO","Pantalón palazzo",3,0,W,L,[]),
("CARGO","Pantalón cargo",1,1,W,L,["utility"]),
("JOGGER","Jogger",1,1,R,L,["sporty_casual"]),
("SPORT_PANTS","Pantalón deportivo",1,1,R,L,["sporty"]),
("LEGGINGS","Leggings",1,0,A,L,["sporty_casual"]),
("SHORTS","Shorts",1,0,R,C,["shorts"]),
("BERMUDA","Bermudas",2,0,R,C,["shorts"]),
("SPORT_SHORTS","Shorts deportivos",1,0,R,C,["shorts","sporty"]),
("SKIRT_MINI","Falda mini",2,0,A,C,["skirt"]),
("SKIRT_MIDI","Falda midi",3,0,R,M,["skirt"]),
("SKIRT_LONG","Falda larga",3,0,W,L,["skirt","wind_sensitive"]),
("SKIRT_PENCIL","Falda lápiz",4,0,A,M,["skirt"]),
],
"FULL_BODY":[
("DRESS_CASUAL","Vestido casual",2,0,R,M,["dress"]),
("DRESS_DAY","Vestido de día",3,0,R,M,["dress"]),
("DRESS_SHIRT_STYLE","Vestido camisero",3,0,R,M,["dress"]),
("DRESS_COCKTAIL","Vestido de coctel",4,0,A,M,["dress"]),
("DRESS_GALA","Vestido de gala",5,0,R,L,["dress","wind_sensitive"]),
("JUMPSUIT","Mono",3,0,R,L,[]),
("OVERALL","Overol",2,1,W,L,[]),
("SUIT","Traje (dos piezas)",4,1,R,L,["suit","pair_set"]),
("TUXEDO","Esmoquin",5,1,R,L,["suit","pair_set"]),
("DRESS_SET","Conjunto de vestir",4,1,R,M,["pair_set"]),
("CASUAL_SET","Conjunto casual",2,1,R,M,["pair_set"]),
("SPORT_SET","Conjunto deportivo",1,1,R,M,["pair_set","sporty"]),
],
"OUTERWEAR":[
("BLAZER","Blazer",4,1,R,M,["tailored","layer_light"]),
("SUIT_JACKET","Saco de vestir",4,1,R,M,["tailored","layer_light"]),
("DENIM_JACKET","Chamarra de mezclilla",2,1,R,C,["denim","layer_light"]),
("LEATHER_JACKET","Chamarra de cuero",3,2,R,C,[]),
("BOMBER","Chamarra bomber",2,2,R,C,[]),
("PUFFER","Chamarra acolchada",2,3,W,M,["heavy"]),
("PUFFER_VEST","Chaleco acolchado",2,2,R,M,["layer_light"]),
("WOOL_COAT","Abrigo de lana",4,3,R,L,["heavy","tailored"]),
("TRENCH","Gabardina",4,2,R,L,["rain_ok"]),
("RAINCOAT","Impermeable",2,1,R,M,["rain_ok"]),
("WINDBREAKER","Cortavientos",1,1,R,M,["sporty","rain_ok"]),
("PARKA","Parka",2,3,W,L,["heavy","rain_ok"]),
("LONG_CARDIGAN","Cárdigan largo",3,1,W,L,["knit","layer_light"]),
("LIGHT_KIMONO","Kimono ligero",2,0,W,L,["layer_light","light_fabric"]),
],
"FOOTWEAR":[
("SNEAKERS_SPORT","Tenis deportivos",1,0,N,N,["sporty","closed"]),
("SNEAKERS_CASUAL","Tenis casuales",2,0,N,N,["closed"]),
("SNEAKERS_MINIMAL","Tenis minimalistas",3,0,N,N,["closed","minimal_sneaker"]),
("OXFORD","Zapatos Oxford",5,0,N,N,["closed","dress_shoe","leather"]),
("DERBY","Zapatos derby",4,0,N,N,["closed","dress_shoe","leather"]),
("LOAFERS","Mocasines",3,0,N,N,["closed","dress_shoe"]),
("PUMPS","Zapatos de salón",4,0,N,N,["closed","heel"]),
("HEELS_GALA","Tacones de gala",5,0,N,N,["heel"]),
("FLATS","Balerinas",3,0,N,N,["closed"]),
("ANKLE_BOOTS","Botines",3,1,N,N,["closed","boot"]),
("CASUAL_BOOTS","Botas casuales",2,2,N,N,["closed","boot"]),
("DRESS_BOOTS","Botas de vestir",4,2,N,N,["closed","boot","dress_shoe"]),
("RAIN_BOOTS","Botas de lluvia",1,1,N,N,["closed","boot","rain_ok"]),
("HIKING_BOOTS","Botas de montaña",1,2,N,N,["closed","boot","sporty","rain_ok"]),
("SANDALS_CASUAL","Sandalias casuales",1,0,N,N,["open"]),
("SANDALS_DRESS","Sandalias de vestir",4,0,N,N,["open","heel"]),
("MULES","Mules",3,0,N,N,["open"]),
("ESPADRILLES","Alpargatas",2,0,N,N,["closed","light_fabric"]),
("BOAT_SHOES","Zapatos náuticos",2,0,N,N,["closed"]),
("RUNNING","Calzado de entrenamiento",1,0,N,N,["closed","sporty"]),
],
"ACC:WATCH":[("WATCH_DRESS","Reloj de vestir",4,0,N,N,["metal"]),("WATCH_CASUAL","Reloj casual",2,0,N,N,[]),("WATCH_SPORT","Reloj deportivo",1,0,N,N,["sporty"])],
"ACC:BELT":[("BELT_DRESS","Cinturón de vestir",4,0,N,N,["leather","metal"]),("BELT_CASUAL","Cinturón casual",2,0,N,N,["leather"])],
"ACC:BAG":[("CLUTCH","Clutch",4,0,N,N,[]),("HANDBAG","Bolsa de mano",3,0,N,N,[]),("TOTE","Tote",2,0,N,N,[]),("CROSSBODY","Bolso bandolera",2,0,N,N,[]),("BRIEFCASE","Portafolio",4,0,N,N,["leather"])],
"ACC:BACKPACK":[("BACKPACK_URBAN","Mochila urbana",2,0,N,N,[]),("BACKPACK_SPORT","Mochila deportiva",1,0,N,N,["sporty"])],
"ACC:GLASSES":[("SUNGLASSES","Lentes de sol",2,0,N,N,[]),("EYEGLASSES","Lentes de vista",3,0,N,N,[])],
"ACC:JEWELRY":[("NECKLACE","Collar",3,0,N,N,["metal"]),("EARRINGS","Aretes",3,0,N,N,["metal"]),("BRACELET","Pulsera",2,0,N,N,["metal"]),("RING","Anillo",3,0,N,N,["metal"])],
"ACC:SCARF":[("SCARF_WOOL","Bufanda de lana",3,2,N,N,[]),("SCARF_LIGHT","Bufanda ligera / pañuelo",2,0,N,N,[])],
"ACC:CAP":[("CAP_CASUAL","Gorra casual",2,0,N,N,["sun"]),("CAP_SPORT","Gorra deportiva",1,0,N,N,["sporty","sun"]),("BEANIE","Gorro de lana",1,2,N,N,[])],
"ACC:HAT":[("HAT_DRESS","Sombrero de vestir",4,0,N,N,["sun"]),("HAT_STRAW","Sombrero de paja",2,0,N,N,["sun","wind_sensitive"])],
}
out=[];codes=set()
for cat,rows in data.items():
    kind="ACCESSORY" if cat.startswith("ACC:") else "GARMENT"
    category=cat.split(":")[1] if kind=="ACCESSORY" else cat
    for code,name,f,w,v,l,tags in rows:
        assert code not in codes,code; codes.add(code)
        assert 1<=f<=5 and 0<=w<=3
        out.append(dict(code=code,name_es=name,kind=kind,category=category,default_formality=f,warmth=w,volume=v,length=l,tags=tags))
doc={"catalog":"subcategories","catalog_version":"1.0.0","scale":{"formality":"1 deportivo/muy informal · 2 casual · 3 smart/business casual · 4 formal · 5 etiqueta","warmth":"0 sin abrigo · 1 ligero · 2 medio · 3 pesado"},"items":out}
json.dump(doc,open("subcategorias.json","w"),ensure_ascii=False,indent=1)
lab={"TOP":"Prendas superiores","BOTTOM":"Prendas inferiores","FULL_BODY":"Prendas completas","OUTERWEAR":"Capas exteriores","FOOTWEAR":"Calzado"}
md=["# Catálogo de subcategorías v1.0","",
"Catálogo estático versionado (`catalog_version = 1.0.0`, Modelo de datos §7). Fuente de verdad legible por máquina: [`subcategorias.json`](subcategorias.json). Este archivo se genera a partir de él.","",
"Cada subcategoría aporta **valores por defecto** que el motor usa **solo cuando el usuario no confirmó el dato** (Reglas §5.1); si la prenda trae un valor propio (usuario o IA), éste manda. Se marcan como *inferidos* en el desglose.","",
"| Campo | Uso |","| --- | --- |",
"| `default_formality` | Formalidad inferida (1–5) cuando la prenda no la tiene (Reglas §5.1) |",
"| `warmth` | Abrigo 0–3 para el criterio de clima (Reglas §7.4) |",
"| `volume` | Volumen por defecto si la prenda no tiene `fit`; `fit` del usuario lo sustituye (Reglas §8) |",
"| `length` | Longitud para reglas de proporción (Reglas §8) |",
"| `tags` | Banderas que activan reglas: `denim`, `dark_denim`, `shorts`, `skirt`, `dress`, `suit`, `pair_set`, `closed`, `open`, `heel`, `boot`, `rain_ok`, `sporty`, `sporty_casual`, `minimal_sneaker` (excepción smart casual, Reglas §5.4), `dress_shoe`, `leather`, `metal`, `knit`, `heavy`, `layer_light`, `light_fabric`, `wind_sensitive`, `sun`, `graphic`, `tailored`, `utility`, `sleeveless` |","",
"Notas de uso:","- El material (p. ej. ante) y el clima (lluvia) se evalúan con los atributos de la prenda, no solo con la subcategoría; `rain_ok` indica que la subcategoría soporta lluvia por diseño.","- `pair_set` marca prendas completas que se tratan como una sola pieza; el motor no las separa.","- Fuera del MVP: corbatas, pajaritas y cinturones ocasionales no están en la lista de accesorios del PRD §10.2; se evaluarán como ampliación del catálogo.","- Agregar o cambiar una subcategoría incrementa `catalog_version`; los códigos publicados son estables y nunca se reutilizan.",""]
groups=collections.OrderedDict()
for it in out:
    key=(it["kind"],it["category"]); groups.setdefault(key,[]).append(it)
accl={"WATCH":"Relojes","BELT":"Cinturones","BAG":"Bolsas","BACKPACK":"Mochilas","GLASSES":"Lentes","JEWELRY":"Joyería","SCARF":"Bufandas","CAP":"Gorras y gorros","HAT":"Sombreros"}
for (kind,cat),rows in groups.items():
    md.append(f"## {lab.get(cat) if kind=='GARMENT' else 'Accesorios — '+accl[cat]}  (`{cat}`)")
    md+=["","| Código | Nombre | Formalidad | Abrigo | Volumen | Longitud | Tags |","| --- | --- | --- | --- | --- | --- | --- |"]
    for r in rows:
        md.append(f"| `{r['code']}` | {r['name_es']} | {r['default_formality']} | {r['warmth']} | {r['volume'] or '—'} | {r['length'] or '—'} | {', '.join(r['tags']) or '—'} |")
    md.append("")
open("subcategorias.md","w").write("\n".join(md))
print(len(out),"subcategorías en",len(groups),"grupos")
