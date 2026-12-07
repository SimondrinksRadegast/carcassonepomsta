# Pomezí

První webový prototyp hry s krajinou pro dva hráče u jednoho zařízení.

## Spuštění

[Hrát Pomezí v prohlížeči](https://simondrinksradegast.github.io/carcassonepomsta/)

Pro místní spuštění použij z kořene repozitáře `python3 -m http.server 4173 --directory web` a otevři `http://localhost:4173`. Instalace dalších balíčků není potřeba.

## Pravidla prototypu

- Dílky pokládej vedle mapy tak, aby každý společný okraj odpovídal sousedovi. Otočit můžeš tlačítkem nebo klávesou R.
- Za napojení řeky nebo stezky získáš dva body. Za napojení louky získáš jeden bod.
- Po položení se hráči střídají. Dílky, které nikam nepasují ani po otočení, jde odložit.
- Po dobrání dílků rozhoduje vyšší skóre. Při shodě nastává remíza.
