// North, east, south, west in the printed orientation. Landmarks are part
// of the tile definition so the renderer and the rules share one vocabulary.
function tile(name, edges, landmark, description) {
  return { name, edges: [...edges], landmark, description };
}

export const start = tile("U pramene", "mcrc", "village", "Vesnice se dvěma cestami a pramenem.");
export const bend = tile("Horská stezka", "ccmm", "woods", "Stezka zatáčí mezi smrky.");
export const stream = tile("Říční údolí", "rmrm", "woods", "Řeka protéká lesem.");

export const pack = [
  tile("Meandr", "mrrm", "woods", "Řeka se stáčí kolem lesa."),
  tile("Přístaviště", "cmrm", "dock", "Cesta končí na molu u zátoky."),
  bend,
  tile("Podhůří", "mcmm", "village", "Jedna cesta končí ve vsi."),
  stream,
  tile("Pramen", "rmmm", "spring", "Pramen napájí řeku."),
  tile("Tři lípy", "ccmc", "junction", "Rozcestí se třemi rameny."),
  tile("Samota", "mmmm", "village", "Vesnice uprostřed luk bez cest."),
  tile("Lesní cesta", "cmcm", "woods", "Stezka vede napříč lesem."),
  tile("Rybářská osada", "mcmr", "village", "Cesta i řeka končí ve vsi."),
  tile("Lužní les", "mmrr", "grove", "Zákrut řeky v listnatém háji."),
  tile("Sad u cesty", "mmcc", "grove", "Cesta zatáčí kolem sadu."),
  tile("Jezero", "mrmm", "lake", "Řeka ústí do jezera."),
  tile("Strážní věž", "mmcm", "tower", "Stezka končí pod věží."),
  tile("Soutok", "rrrm", "grove", "Tři říční ramena se spojují."),
  tile("Dvojitý zákrut", "rccr", "woods", "Cesta a řeka zatáčejí odděleně."),
  tile("Kamenný most", "rcrc", "bridge", "Cesta přechází řeku. Trasy se nespojují."),
  tile("Čtyři směry", "cccc", "junction", "Křižovatka se čtyřmi rameny."),
  tile("Náves", "cmcc", "village", "Do vesnice vedou tři cesty."),
  tile("Dolní Lhota", "mcmc", "village", "Dvě protilehlé cesty vedou na náves."),
  tile("Polní cesta", "mcmc", "fields", "Stezka mezi dvěma poli."),
  tile("Mlýnská strouha", "rmrc", "mill", "Cesta končí u mlýna na břehu řeky."),
  tile("Skalní průsmyk", "mccm", "rocks", "Stezka zatáčí mezi skalami."),
  tile("Obilné lány", "mmmm", "fields", "Otevřená krajina bez cest.")
];
