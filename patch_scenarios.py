r"""
patch_scenarios.py : prépare les pages existantes pour s'afficher DANS la page « Scénarios ».

Usage (depuis la racine du dépôt, avec le chemin du dossier src) :
    python patch_scenarios.py mon-app-3d\src

Pour chaque fichier : sauvegarde en .bak, modifications exactes (un seul endroit chacune),
fins de ligne conservées. Relancer le script est sans danger (les modifications déjà faites sont ignorées).
Si un motif n'est pas trouvé, le fichier n'est PAS modifié et le script le dit.
"""
import pathlib
import sys

EDITS = {
    # Boutons de scénario qui restent dans la page (au lieu d'ouvrir une autre page)
    "components/ScenarioNav.jsx": [
        ("export default function ScenarioNav({ current, mainPath = '/simulation', showSimBadge = false, onSelect }) {",
         "export default function ScenarioNav({ current, mainPath = '/simulation', showSimBadge = false, onSelect, inline = false }) {"),
        ("if (s.path) {",
         "if (inline && onSelect) {\n          return <button key={s.id} onClick={() => onSelect(s.id)} style={style}>{s.label}</button>;\n        }\n        if (s.path) {"),
    ],
    # Mode « intégré » : pas de fond plein écran ni de marges de page
    "ComparePage.jsx": [
        ("export default function ComparePage({ base, sim, buildings, center, makeLayers, legend, extra, zoomLabel = '🔍 Zoom' }) {",
         "export default function ComparePage({ base, sim, buildings, center, makeLayers, legend, extra, zoomLabel = '🔍 Zoom', embedded = false, onSelectScenario }) {"),
        ("<div style={{ minHeight: '100vh', background: '#0f1115', padding: '10px 20px 30px', color: 'white', boxSizing: 'border-box' }}>",
         "<div style={embedded ? { color: 'white', boxSizing: 'border-box' } : { minHeight: '100vh', background: '#0f1115', padding: '10px 20px 30px', color: 'white', boxSizing: 'border-box' }}>"),
        ("<ScenarioNav current={sim.scenario.id} />",
         "<ScenarioNav current={sim.scenario.id} inline={embedded} onSelect={embedded ? onSelectScenario : undefined} />"),
    ],
    "AppRueFermee.jsx": [
        ("export default function AppRueFermee() {",
         "export default function AppRueFermee({ embedded = false, onSelectScenario }) {"),
        ("height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>Chargement",
         "height: embedded ? 320 : '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>Chargement"),
        ("legend={legend} extra={extra} zoomLabel=\"🔍 Zoom sur la rue\"",
         "legend={legend} extra={extra} zoomLabel=\"🔍 Zoom sur la rue\" embedded={embedded} onSelectScenario={onSelectScenario}"),
    ],
    "AppVoieReservee.jsx": [
        ("export default function AppVoieReservee() {",
         "export default function AppVoieReservee({ embedded = false, onSelectScenario }) {"),
        ("height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>Chargement",
         "height: embedded ? 320 : '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>Chargement"),
        ("legend={legend} extra={extra} zoomLabel=\"🔍 Zoom sur l'axe\"",
         "legend={legend} extra={extra} zoomLabel=\"🔍 Zoom sur l'axe\" embedded={embedded} onSelectScenario={onSelectScenario}"),
    ],
    # Le lien « Scénarios » de la barre mène à la nouvelle page
    "components/Navbar.jsx": [
        ("const PAGES_SCENARIOS = ['/simulation', '/rue-fermee', '/voie-reservee'];",
         "const PAGES_SCENARIOS = ['/scenarios', '/simulation', '/rue-fermee', '/voie-reservee'];"),
        ('to="/simulation"', 'to="/scenarios"'),
    ],
}


def patcher(racine):
    tout_ok = True
    for rel, modifs in EDITS.items():
        chemin = racine / rel
        if not chemin.exists():
            print(f"INTROUVABLE  {rel}")
            tout_ok = False
            continue

        brut = chemin.read_bytes().decode("utf-8")
        crlf = "\r\n" in brut
        texte = brut.replace("\r\n", "\n")
        nouveau, faits, deja = texte, 0, 0
        erreur = None

        for ancien, remplacement in modifs:
            if remplacement in nouveau:
                deja += 1
                continue
            n = nouveau.count(ancien)
            if n != 1:
                erreur = f"motif trouvé {n} fois (attendu 1) : {ancien[:70]}"
                break
            nouveau = nouveau.replace(ancien, remplacement)
            faits += 1

        if erreur:
            print(f"ECHEC        {rel} : {erreur}  (fichier non modifié)")
            tout_ok = False
            continue
        if faits == 0:
            print(f"DEJA FAIT    {rel}")
            continue

        sauvegarde = chemin.with_name(chemin.name + ".bak")
        if not sauvegarde.exists():
            sauvegarde.write_bytes(brut.encode("utf-8"))
        chemin.write_bytes((nouveau.replace("\n", "\r\n") if crlf else nouveau).encode("utf-8"))
        print(f"MODIFIE      {rel} ({faits} modification(s))")
    return tout_ok


if __name__ == "__main__":
    racine = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".").resolve()
    print(f"Dossier : {racine}\n")
    sys.exit(0 if patcher(racine) else 1)
