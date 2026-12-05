"""Vérifie, SANS modèle de langage, le chemin : rue pas prête -> Airflow -> scénario prêt.

Aucune requête Gemini/Groq n'est consommée. Le script :
  1. affiche la configuration Airflow vue depuis le conteneur (sans montrer le mot de passe) ;
  2. teste que l'API d'Airflow répond et accepte les identifiants ;
  3. choisit une rue de l'index qui n'a pas encore de scénario (ou celle donnée en argument) ;
  4. appelle trigger_simulation, exactement comme le fait le chatbot ;
  5. suit get_scenario toutes les 5 s jusqu'à « ready » ou « failed » (4 minutes au plus) ;
  6. affiche un résumé de get_kpi.

Usage, depuis la racine du dépôt :
  docker compose --profile chat --profile airflow run --rm chat-api python chat-api/test_parcours_airflow.py
  docker compose --profile chat --profile airflow run --rm chat-api python chat-api/test_parcours_airflow.py rue-d-annaba
"""
import json
import os
import sys
import time

import httpx

sys.path.insert(0, "chat-api")
import outils_scenario as scen

ATTENTE_MAX_S = 240
PAS_S = 5


def etape(titre):
    print(f"\n=== {titre}")


def rues_sans_scenario():
    index = json.loads(scen.INDEX.read_text(encoding="utf-8"))["streets"]
    existants = {p.name for p in scen.SCEN.iterdir() if p.is_dir()} if scen.SCEN.exists() else set()
    triees = sorted(index.items(), key=lambda kv: -kv[1]["length_m"])
    return [(sid, v["name"], v["length_m"]) for sid, v in triees if sid not in existants]


def main():
    # 1. configuration
    etape("1. Configuration vue depuis le conteneur")
    user, pwd = os.getenv("AIRFLOW_ADMIN_USER"), os.getenv("AIRFLOW_ADMIN_PASSWORD")
    print("AIRFLOW_URL             :", scen.AIRFLOW_URL)
    print("AIRFLOW_ADMIN_USER      :", "défini" if user else "ABSENT")
    print("AIRFLOW_ADMIN_PASSWORD  :", "défini" if pwd else "ABSENT")
    if "localhost" in scen.AIRFLOW_URL or "127.0.0.1" in scen.AIRFLOW_URL:
        print("ATTENTION : dans un conteneur, localhost désigne le conteneur lui-même. "
              "Il faut normalement http://airflow:8080 (nom du service).")
    if not (user and pwd):
        sys.exit("Identifiants absents : complète le .env puis recrée le service (--force-recreate).")

    # 2. Airflow répond-il et accepte-t-il les identifiants ?
    etape("2. Airflow répond-il ?")
    try:
        sante = httpx.get(f"{scen.AIRFLOW_URL}/health", timeout=10)
        print("GET /health            ->", sante.status_code)
        dag = httpx.get(f"{scen.AIRFLOW_URL}/api/v1/dags/closed_street", auth=(user, pwd), timeout=10)
        print("GET dags/closed_street ->", dag.status_code,
              "(401 = identifiants refusés, 404 = DAG absent)" if dag.status_code != 200 else "(DAG trouvé)")
        if dag.status_code == 200:
            print("DAG en pause ?         ->", dag.json().get("is_paused"))
    except httpx.HTTPError as e:
        sys.exit(f"Airflow injoignable depuis le conteneur : {type(e).__name__}. Vérifie AIRFLOW_URL.")

    # 3. choix de la rue
    etape("3. Rue à calculer")
    candidates = rues_sans_scenario()
    if len(sys.argv) > 1:
        street_id = sys.argv[1]
    elif candidates:
        print("Rues de l'index sans scénario (les plus longues d'abord) :")
        for sid, nom, longueur in candidates[:8]:
            print(f"  {sid:35} {longueur:8.1f} m  {nom}")
        street_id = candidates[0][0]
    else:
        sys.exit("Toutes les rues de l'index ont déjà un dossier.")
    print("Rue choisie :", street_id)
    print("État avant  :", scen.get_scenario(street_id))

    # 4. déclenchement, comme le chatbot
    etape("4. trigger_simulation")
    res = scen.trigger_simulation(street_id)
    print(json.dumps(res, ensure_ascii=False))
    if res.get("statut") not in ("lance", "deja_en_cours"):
        sys.exit("Rien n'a été lancé : lis le champ statut ci-dessus "
                 "(airflow_indisponible = mauvaise URL, erreur http 401 = identifiants, rue_inconnue = hors index).")

    # 5. suivi
    etape("5. Suivi de l'état (comme la vue 3D, toutes les 5 s)")
    debut, dernier = time.time(), None
    while time.time() - debut < ATTENTE_MAX_S:
        etat = scen.get_scenario(street_id)
        if etat != dernier:
            print(f"  +{time.time() - debut:5.0f} s  {etat}")
            dernier = etat
        if etat["statut"] in ("ready", "failed"):
            break
        time.sleep(PAS_S)
    else:
        sys.exit(f"Toujours pas prêt après {ATTENTE_MAX_S} s : ouvre http://localhost:8080, DAG closed_street.")

    if dernier["statut"] == "failed":
        sys.exit("Le calcul a échoué : regarde le run dans Airflow, et data/scenarios/<rue>/status.json.")

    # 6. résumé
    etape("6. get_kpi")
    kpi = scen.get_kpi(street_id=street_id)
    print("source     :", kpi.get("source"))
    print("tirage     :", kpi.get("tirage"))
    print("impact     :", json.dumps(kpi.get("impact"), ensure_ascii=False))
    print("validation :", json.dumps(kpi.get("validation"), ensure_ascii=False))
    print(f"\nOK : calcul terminé en {time.time() - debut:.0f} s.")


if __name__ == "__main__":
    main()
