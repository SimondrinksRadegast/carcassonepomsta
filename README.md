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

## Pravidla prototypu

- Dílky pokládej vedle mapy tak, aby každý společný okraj odpovídal sousedovi. Kresba i okraje se otáčejí společně o 90° tlačítky nebo klávesou R doprava a Shift + R doleva.
- Za napojení řeky nebo stezky získáš dva body. Za napojení louky získáš jeden bod.
- Po položení můžeš na právě položeném dílku označit jednu otevřenou řeku nebo stezku. Každý hráč má tři značky a v jedné síti smí založit jednu vlastní expedici. Na stejné síti mohou být značky více hráčů.
- Všechny hrany stejného typu na jednom dílku patří do stejné sítě. Trasa vedoucí k prázdnému poli má otevřený konec. Po uzavření všech konců získá každý označený hráč dva body a jeden navíc za každé dva dílky v síti. Značky z uzavřené sítě se vrátí do zásoby.
- Na konci hry přidají otevřené sítě svým označeným hráčům bod za každé tři dílky. Každý hráč získá bonus za danou síť jednou, i když se po spojení sítí ocitne v téže síti víc jeho značek.
- Dílky, které nikam nepasují ani po otočení, jde odložit. Vyhrává nejvyšší skóre. Při shodě na prvním místě si hráči vítězství rozdělí.

## Testy

Herní pravidla ověří příkaz `node --test`.
