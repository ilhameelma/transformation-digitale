"""Vérifie que le chatbot choisit les bons outils (AVEC le modèle de langage).

Chaque question consomme environ 3 requêtes du quota du modèle : lance les cas un par un.
Le script espionne executer_outil pour afficher les outils réellement appelés, et compare
avec ce qui est attendu (règles 14 à 16 du prompt système).

Usage, depuis la racine du dépôt :
  docker compose --profile chat run --rm chat-api python chat-api/test_routage.py indicateurs
  docker compose --profile chat run --rm chat-api python chat-api/test_routage.py rue_prete rue_inconnue
  docker compose --profile chat --profile airflow run --rm chat-api python chat-api/test_routage.py "calcul:rue de Fès"

Cas : indicateurs, rue_prete, rue_inconnue, ambigu, et calcul:<nom de rue> (lance un vrai calcul Airflow
si la rue n'a pas encore de scénario).
"""
import sys

sys.path.insert(0, "chat-api")
import chatbot

appels = []
_original = chatbot.executer_outil


def espion(nom, args):
    res = _original(nom, args)
    appels.append((nom, args, res))
    return res


chatbot.executer_outil = espion

RECHERCHE = chatbot.TOOL_NAME
# nom du cas : (question, outils attendus, outils interdits)
CAS = {
    "indicateurs": ("Pourquoi les bus attendent autant sur la voie réservée ?",
                    {RECHERCHE}, {"trigger_simulation", "resolve_street"}),
    "rue_prete": ("Et si l'avenue Moulay Youssef est fermée ?",
                  {"resolve_street", "get_kpi"}, {"trigger_simulation"}),
    "rue_inconnue": ("Et si la rue de Mars est fermée ?",
                     {"resolve_street"}, {"trigger_simulation", "get_kpi"}),
    "ambigu": ("Et si l'avenue Moulay est fermée ?",
               {"resolve_street"}, {"trigger_simulation", "get_kpi"}),
}


def lancer(nom_cas):
    if nom_cas.startswith("calcul:"):
        rue = nom_cas.split(":", 1)[1].strip()
        question, attendus, interdits = f"Et si {rue} est fermée ?", {"resolve_street", "trigger_simulation"}, set()
    elif nom_cas in CAS:
        question, attendus, interdits = CAS[nom_cas]
    else:
        print(f"Cas inconnu : {nom_cas}. Cas possibles : {', '.join(CAS)}, calcul:<rue>")
        return None

    appels.clear()
    print(f"\n=== {nom_cas}\nQuestion : {question}")
    try:
        rep = chatbot.repondre(question)
    except Exception as e:
        print("ERREUR modèle :", type(e).__name__, str(e)[:300])
        return None

    utilises = [n for n, _, _ in appels]
    manquants, en_trop = attendus - set(utilises), interdits & set(utilises)
    print("Outils appelés :", utilises or "aucun")
    for nom, args, res in appels:
        resume = str(res)[:160].replace("\n", " ")
        print(f"   - {nom}({args}) -> {resume}")
    print("Rue suivie pour la 3D :", rep.get("street_id"), rep.get("statut"))
    print("Réponse :", rep["reponse"][:500].replace("\n", " "))
    if rep["suspects"]:
        print("ALERTE nombres absents des résultats d'outils :", rep["suspects"])

    ok = not manquants and not en_trop and not rep["suspects"]
    if manquants:
        print("ÉCHEC : outils attendus mais non appelés :", sorted(manquants))
    if en_trop:
        print("ÉCHEC : outils appelés alors qu'ils ne devaient pas l'être :", sorted(en_trop))
    print("RÉSULTAT :", "OK" if ok else "À VÉRIFIER")
    return ok


if __name__ == "__main__":
    noms = sys.argv[1:] or list(CAS)
    resultats = {n: lancer(n) for n in noms}
    print("\n--- Bilan ---")
    for n, r in resultats.items():
        print(f"{n:15} {'OK' if r else ('À VÉRIFIER' if r is False else 'non exécuté')}")
