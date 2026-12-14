# Pomezí

Webová hra s krajinou pro dva až čtyři hráče u jednoho zařízení.

## Spuštění

[Hrát Pomezí v prohlížeči](https://simondrinksradegast.github.io/carcassonepomsta/)

Pro místní spuštění použij z kořene repozitáře `python3 -m http.server 4173 --directory web` a otevři `http://localhost:4173`. Instalace dalších balíčků není potřeba.

## Mapa a délka hry

Mapa roste na všechny strany. Na začátku jsou na ní čtyři dílky. V nabídce **Nová partie** vyber 24, 72 (výchozí), 144 nebo 288 dalších dílků. Zásoba určuje délku hry, mapa nemá pevný okraj.

Mapu posuň tažením myši, dotykem nebo šipkami po zaměření mapy. Tlačítka − a + mění měřítko. **Celá mapa** zobrazí i volná sousední pole. V přehledu s velmi malými políčky první kliknutí na volné pole přiblíží detail. **Najít tah** postupně zaměří všechna platná místa pro aktuální otočení, Enter potvrdí výběr. **Poslední tah** vrátí pohled k naposledy položenému dílku.

## Atlas dílků

Každá sada obsahuje 24 různých dílků. Atlas nad mapou ukazuje jejich názvy, kresby, popisy a zbývající počty včetně právě nabízeného dílku. První je vždy Meandr, ostatní se zamíchají. Most vede cestu přes řeku. U mlýna, mola, věže nebo ve vesnici může cesta končit. Rozcestí poznáš podle rozcestníku, vesnici podle skupiny domů. Pole, lesy a skály mají na hranách stejný význam jako louka.

Katalog je v `web/tiles.mjs`. Čtveřice znaků popisuje sever, východ, jih a západ (`m` louka, `r` řeka, `c` cesta). Kresba, otočení i kontrola sousedů čtou stejné hrany.

## Hráči a body

V nabídce **Nová partie** nastav 2–4 hráče, jejich jména a případně bodový cíl (1–999). Prázdné pole znamená hru do dobrání balíčku. Jméno, barevný symbol, body a počet volných značek najdeš nad mapou. Stejný symbol uvidíš na mapě. **Přehled bodů** ukáže pořadí a rozpis na okraje, uzavření a závěrečné bonusy.

Po dosažení cíle kterýmkoli hráčem se dohraje aktuální kolo, potom se přidají závěrečné bonusy. Vítězem se tak může stát i jiný hráč. Pokud dílky dojdou dřív, partie skončí jejich dobráním.

## Společná pravidla

- Dílky pokládej vedle mapy tak, aby každý společný okraj odpovídal sousedovi. Kresba i okraje se otáčejí společně o 90° tlačítky nebo klávesou R doprava a Shift + R doleva.
- Za napojení řeky nebo stezky získáš dva body. Za napojení louky získáš jeden bod.
- Každý hráč má tři značky. Na nový dílek může umístit jednu. Po dokončení trasy nebo vesnice se značky vrátí majitelům. Rozbal **Značky na mapě** a vyber trasu nebo vesnici pro její zvýraznění.
- Dílky, které nikam nepasují ani po otočení, jde odložit. Vyhrává nejvyšší skóre. Při shodě na prvním místě si hráči vítězství rozdělí.

## Expedice údolím (výchozí)

- Po položení můžeš na právě položeném dílku označit jednu otevřenou řeku nebo stezku. Každý hráč má tři značky a v jedné síti smí založit jednu vlastní expedici. Na stejné síti mohou být značky více hráčů.
- Všechny hrany stejného typu na jednom dílku patří do stejné sítě. Trasa vedoucí k prázdnému poli má otevřený konec. Po uzavření všech konců získá každý označený hráč dva body a jeden navíc za každé dva dílky v síti. Značky z uzavřené sítě se vrátí do zásoby.
- Na konci hry přidají otevřené sítě svým označeným hráčům bod za každé tři dílky. Každý hráč získá bonus za danou síť jednou, i když se po spojení sítí ocitne v téže síti víc jeho značek.

## Správci údolí

V **Nová partie → Režim** vyber **Správci údolí**. I tady získáváš body za okraje. Navíc můžeš spravovat vesnice a soupeřit o převahu na trasách.

1. Po položení dílku můžeš obsadit jednu vesnici nebo neobsazenou trasu na tomto dílku. Značka kdekoli podél trasy blokuje další obsazení. Můžeš si vybrat i trasu, kterou právě uzavíráš.
2. U rozcestníku a ve vesnici každá stezka končí. Vyber konkrétní směr podle polohy dílku na mapě. Pokud se dvě ramena propojí oklikou, tvoří jednu trasu a dílek se započítá jen jednou. Říční ramena se vždy spojují. Most vede stezku přes řeku samostatně.
3. Po umístění značky nebo vynechání této možnosti se vyhodnotí všechny dokončené trasy a vesnice v okolí, i soupeřovy. Spojením tras se v jedné síti může sejít několik značek. Celý bonus získá hráč s převahou značek. Při shodě ho získá každý z hráčů s nejvyšším počtem.
4. Za vesnici se počítá její vlastní dílek i každý obsazený soused včetně rohů. Dokončíš ji zaplněním všech osmi okolních polí.

| Objekt | Při dokončení | Na konci, pokud zůstal otevřený |
| --- | --- | --- |
| Stezka | 1 bod za dílek | 1 bod za dílek |
| Řeka | 2 body za dílek | 1 bod za dílek |
| Vesnice | 9 bodů | 1 bod za vesnici a 1 za každého souseda |

Příklad: dva hráči označí každý svou řeku. Po spojení a uzavření řeky o pěti dílcích získají oba po 10 bodech. Kdyby měl první na spojené řece dvě značky a druhý jedinou, dostane 10 bodů jen první. Všechny tři značky se vrátí.

Inspirací pro obsazování tras, převahu a bodování okolí byla [pravidla Carcassonne od Z-Man Games](https://cdn.svc.asmodee.net/production-zman/uploads/2024/09/carcassonne_v3_rulesheet_en-1.pdf), zejména strany 2–6. Pomezí má vlastní krajinu, bodování hran, říční sítě, vesnice a délky partií.

## Testy

Z kořene repozitáře spusť `node --test`. Testy zahrnují simulace celých partií v obou režimech, více hráčů, záporné souřadnice, rotace, smyčky, spojování tras, sousedství vesnic, bodový cíl a soulad historie s konečným skóre.
