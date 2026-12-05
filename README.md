Ton `README` actuel est **très complet et très bien rédigé**. Il ressemble plus à un cahier des charges ou à un rapport de projet universitaire qu'à un README GitHub classique. 

Pour un projet professionnel (et pour attirer l'œil des recruteurs sur GitHub), il faut le rendre **plus visuel, plus court et orienté "produit"**. 

Voici ce qu'il faut améliorer :
1. **Ajouter des badges** (React, Python, Docker, etc.) pour faire pro.
2. **Ajouter une capture d'écran** ou un GIF de ton app (c'est le plus important).
3. **Mettre le "Quick Start" tout en haut** pour qu'on puisse lancer le projet en 2 minutes.
4. **Utiliser un diagramme** pour l'architecture (le texte brut est moins parlant).
5. **Déplacer les détails académiques** (planning, tests d'acceptation, gestion des risques) dans un dossier `docs/` séparé.

Voici une **version améliorée et professionnelle** de ton README (le contenu technique reste le même, mais la forme est optimisée) :

---

### 📝 Le README optimisé (à copier-coller)

```markdown
# 🌍 Jumeau Numérique 3D de Mobilité Urbaine : Rabat

[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)]()
[![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)]()
[![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)]()
[![SUMO](https://img.shields.io/badge/SUMO-Simulation-green?style=for-the-badge)]()
[![Airflow](https://img.shields.io/badge/Airflow-017CEE?style=for-the-badge&logo=Apache%20Airflow&logoColor=white)]()

> **Prototype de jumeau numérique permettant de tester une décision de mobilité urbaine (fermeture de rue, voie de bus, pic de trafic) avant sa mise en œuvre.**
> Projet réalisé dans le cadre du module *Transformation Digitale* (ENSAH) - Équipe de 4 étudiants.

🔗 **[Tester l'application en direct](http://localhost:5173)** *(lien local, nécessite Docker)*

![Capture d'écran de l'application](lien_vers_ton_image.png) 
*(👉 Ajoute ici une belle capture d'écran de ta carte 3D ou du Dashboard)*

---

## 🚀 Le Problème & La Solution

Les communes décident souvent d'aménagements (fermer une rue, créer une voie de bus) à partir de plans 2D, et découvrent l'impact réel après les travaux.

**Notre solution :** Un jumeau numérique 3D qui simule le trafic via **SUMO** et permet de comparer visuellement et chiffrement la situation actuelle avec un scénario simulé.

### ✨ Fonctionnalités Clés

- **Vue 3D interactive** : Bâtiments OpenStreetMap, trafic animé (Deck.gl / Cesium).
- **4 Scénarios** : Situation actuelle, Pic de trafic (+30%), Rue fermée, Voie réservée aux bus.
- **Dashboard Décideur** : KPI comparatifs (temps, vitesse, congestion, CO₂).
- **Assistant IA (RAG)** : Un chatbot capable de répondre à des questions ("Et si on ferme l'avenue Moulay Youssef ?") et de déclencher automatiquement les simulations via Airflow.
- **Orchestration automatique** : Airflow lance les calculs SUMO en arrière-plan.

---

## 🏗️ Architecture Technique

```mermaid
graph LR
    A[OSMnx / OSM] --> B(SUMO)
    C[Scripts Python] --> B
    B --> D{Export JSON/GeoJSON}
    D --> E[Vue 3D Deck.gl / Cesium]
    D --> F[Chatbot RAG]
    F --> G[Airflow]
    G --> B
```

| Composant | Technologies |
|-----------|--------------|
| **Frontend** | React, Deck.gl, MapLibre, CesiumJS |
| **Backend** | Node.js, Prisma (Auth) |
| **Simulation** | Python, SUMO 1.28.0 |
| **Orchestration** | Airflow (DAGs) |
| **IA & RAG** | FastAPI, ChromaDB, LLM (Gemini) |
| **Déploiement** | Docker, Docker Compose, Nginx |

---

## ⚡ Démarrage Rapide (Quick Start)

### Prérequis
- Docker Desktop (démarré)
- Git
- Une clé API Gemini (gratuite sur Google AI Studio)

### 1. Cloner le dépôt
```bash
git clone https://github.com/ilhameelma/transformation-digitale.git
cd transformation-digitale
```

### 2. Configurer l'environnement
```bash
cp .env.example .env
# Ouvrir .env et renseigner votre clé OPENAI_API_KEY (clé Gemini)
```

### 3. Lancer l'application complète
```bash
docker compose --profile chat --profile airflow up --build -d
```

### 4. Accéder aux services
- **Application (Vue 3D & Chat)** : [http://localhost:5173](http://localhost:5173)
- **Airflow** : [http://localhost:8080](http://localhost:8080) (admin/admin)
- **API Chatbot** : [http://localhost:8000/docs](http://localhost:8000/docs)

*(Le premier build prend environ 5 à 10 minutes pour télécharger SUMO et les modèles d'IA).*

---

## 📂 Structure du Projet

```
transformation-digitale/
├── docker-compose.yml
├── data/                # Données générées (réseau, trajectoires, KPI)
├── sim/                 # Simulation SUMO
├── traffic/             # Génération de la demande & calcul des KPIs
├── chat-api/            # API du Chatbot (FastAPI + RAG)
├── airflow/             # DAGs d'orchestration
├── mon-app-3d/          # Interface React (Vue 3D & Dashboard)
├── docs/                # Documentation, cahier des charges, rapport
└── mon-backend/         # API Node.js (Authentification)
```

---

## 🧠 Fonctionnement du Chatbot & Airflow

1. L'utilisateur demande : *"Et si on ferme l'avenue Moulay Youssef ?"*
2. Le RAG cherche dans la base vectorielle si la rue a déjà été simulée.
3. **Si oui** : Il répond avec les chiffres exacts.
4. **Si non** : Il déclenche un DAG Airflow qui lance une simulation SUMO à la volée. La carte se met à jour automatiquement avec le nouveau tracé.

*(Voir la section [Chatbot, Airflow et vue 3D](docs/AIRFLOW.md) pour les détails techniques).*

---

## ⚠️ Transparence & Limites

- **Données simulées** : Le trafic est généré par SUMO (trajets aléatoires calés sur des sources ouvertes). **Ce ne sont pas des données observées.**
- **Prototype** : Ce projet est un MVP académique. Il n'est pas destiné à une aide à la décision opérationnelle sans une calibration préalable avec des données réelles (comptages, traces GPS).
- **Quotas IA** : Le modèle Gemini gratuit est limité à 20 requêtes/jour.

---

## 👥 Équipe & Remerciements

Projet réalisé par :
- **Ilhame El Mettichi**
- **Soumya Laaouina**
- **Meryem Q.**

Encadré par **Hind Abida** (ENSAH).

---

## 📜 Licence

Les données OpenStreetMap sont sous licence ODbL (© contributeurs OpenStreetMap). 
Le code de ce projet est sous licence MIT.
```

---

### 💡 Ce que tu dois faire maintenant :

1. **Fais un dossier `docs/`** dans ton projet.
2. **Crée un fichier `docs/RAPPORT_COMPLET.md`** et mets-y toute la partie "académique" de ton ancien README (Planning, Tests d'acceptation, Risques et plans B, Sources de données, etc.).
3. **Ajoute une capture d'écran** de ton app à la place de `lien_vers_ton_image.png`.
4. **Copie-colle** le nouveau README à la racine de ton projet.

Ce nouveau README donnera immédiatement envie à un recruteur de cliquer sur ton lien et de tester ton projet ! 🚀
