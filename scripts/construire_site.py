#!/usr/bin/env python3
"""Assemble le site à partir des données : un seul fichier site/index.html, lisible hors ligne.

Usage : python3 scripts/construire_site.py

Lit data/questions.json, data/fiches/*.json, data/recalculs/*.json et, s'il existe,
data/verdicts.json (verdicts relus par un humain, qui remplacent le verdict calculé).
"""
import json
from collections import Counter
from datetime import date
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
DATA = RACINE / "data"
MODELE = RACINE / "maquettes" / "ancien-site" / "modele.html"
SORTIE = RACINE / "maquettes" / "ancien-site" / "index.html"


def lire(chemin):
    with open(chemin, encoding="utf-8") as f:
        return json.load(f)


def lire_dossier(nom):
    dossier = DATA / nom
    return [lire(p) for p in sorted(dossier.glob("*.json"))] if dossier.exists() else []


def verdict_calcule(sens):
    """Règle simple et publique (voir la page Méthode). `sens` : liste des sens trouvés, un par étude."""
    n = len(sens)
    if n < 2:
        return "pas-etudie"
    compte = Counter(sens)
    majoritaire, nb = compte.most_common(1)[0]
    part = nb / n
    if majoritaire != "mitige" and part >= 0.75:
        return "solide" if n >= 3 else "fragile"
    minoritaires = n - nb - compte.get("mitige", 0)
    if minoritaires >= 2 or (majoritaire != "mitige" and minoritaires / n >= 0.25):
        return "contradictoire"
    return "fragile"


def main():
    questions = lire(DATA / "questions.json")
    fiches = [f for f in lire_dossier("fiches") if f.get("verification", {}).get("statut") != "a-trancher"]
    en_attente = [f["id"] for f in lire_dossier("fiches") if f.get("verification", {}).get("statut") == "a-trancher"]
    recalculs = lire_dossier("recalculs")
    relus = lire(DATA / "verdicts.json") if (DATA / "verdicts.json").exists() else {}

    verdicts = {}
    for q in questions["questions"]:
        sens = [r["sens"] for f in fiches for r in f.get("resultats", []) if r.get("question") == q["id"]]
        calcule = verdict_calcule(sens)
        relu = relus.get(q["id"], {})
        verdicts[q["id"]] = {
            "verdict": relu.get("verdict", calcule),
            "verdict_calcule": calcule,
            "relu_par_humain": bool(relu),
            "explication": relu.get("explication"),
            "repartition": dict(Counter(sens)),
            "nb_etudes": len(sens),
        }

    compares = sum(f["verification"]["champs_compares"] for f in fiches if "verification" in f)
    desaccords = sum(len(f["verification"]["desaccords"]) for f in fiches if "verification" in f)
    donnees = {
        "questions": questions,
        "fiches": fiches,
        "recalculs": recalculs,
        "verdicts": verdicts,
        "stats": {
            "nb_etudes": len(fiches),
            "en_attente": en_attente,
            "champs_compares": compares,
            "desaccords": desaccords,
            "acces_libre": sum(1 for f in fiches if f.get("acces_libre") == "oui"),
            "donnees_partagees": sum(1 for f in fiches if f.get("donnees_partagees", {}).get("statut") in ("oui", "partiel")),
            "femmes": sum(1 for f in fiches if f.get("population", {}).get("sexe") in ("femmes", "les deux")),
        },
        "mise_a_jour": date.today().strftime("%d/%m/%Y"),
    }
    html = MODELE.read_text(encoding="utf-8")
    bloc = json.dumps(donnees, ensure_ascii=False).replace("</", "<\\/")
    SORTIE.write_text(html.replace("/*__DONNEES__*/null", bloc), encoding="utf-8")
    print(f"Site construit : {SORTIE.relative_to(RACINE)} ({len(fiches)} études, {len(recalculs)} recalculs)")
    if en_attente:
        print(f"Non publiées (désaccords à trancher) : {', '.join(en_attente)}")


if __name__ == "__main__":
    main()
