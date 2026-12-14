# Pomezí

Webová hra s krajinou pro dva až čtyři hráče u jednoho zařízení.

## Spuštění

[Hrát Pomezí v prohlížeči](https://simondrinksradegast.github.io/carcassonepomsta/)

Pro místní spuštění použij z kořene repozitáře `python3 -m http.server 4173 --directory web` a otevři `http://localhost:4173`. Instalace dalších balíčků není potřeba.

## Pravidla prototypu

- Dílky pokládej vedle mapy tak, aby každý společný okraj odpovídal sousedovi. Kresba i okraje se otáčejí společně o 90° tlačítky nebo klávesou R doprava a Shift + R doleva.
- Za napojení řeky nebo stezky získáš dva body. Za napojení louky získáš jeden bod.
- Po položení můžeš na právě položeném dílku označit jednu otevřenou řeku nebo stezku. Každý hráč má tři značky a v jedné síti smí založit jednu vlastní expedici. Na stejné síti mohou být značky více hráčů.
- Všechny hrany stejného typu na jednom dílku patří do stejné sítě. Trasa vedoucí k prázdnému poli nebo ven z desky má otevřený konec. Po uzavření všech konců získá každý označený hráč dva body a jeden navíc za každé dva dílky v síti. Značky z uzavřené sítě se vrátí do zásoby.
- Po dobrání balíčku přidají otevřené sítě svým označeným hráčům bod za každé tři dílky. Každý hráč získá bonus za danou síť jednou, i když se po spojení sítí ocitne v téže síti víc jeho značek.
- Dílky, které nikam nepasují ani po otočení, jde odložit. Vyhrává nejvyšší skóre. Při shodě na prvním místě si hráči vítězství rozdělí.

## Testy

Herní pravidla ověří příkaz `node --test`.
