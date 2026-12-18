#!/usr/bin/env python3
"""Compare les deux fiches remplies indépendamment pour une étude, et produit la fiche finale.

Usage : python3 scripts/comparer_fiches.py [id ...]   (sans argument : toutes les études)

Entrées :
  data/fiches-brutes/<id>.a.json et <id>.b.json   fiches des deux agents
  data/arbitrages/<id>.json (facultatif)           choix d'un humain pour chaque désaccord,
                                                    sous la forme {"champ": valeur retenue}
Sortie :
  data/fiches/<id>.json   fiche finale, avec un bloc "verification"

Seuls les champs factuels sont comparés (année, DOI, accès, données, type d'étude, population,
sens des résultats). Les textes libres (résumés, limites) ne peuvent pas être identiques mot pour
mot : on garde ceux de l'agent A, et la citation exacte de l'agent B est conservée à côté pour relecture.
"""
import json
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
BRUTES = RACINE / "data" / "fiches-brutes"
ARBITRAGES = RACINE / "data" / "arbitrages"
FINALES = RACINE / "data" / "fiches"

CHAMPS = [
    "citation.annee",
    "citation.doi",
    "acces_libre",
    "donnees_partagees.statut",
    "code_partage.statut",
    "type_etude",
    "population.sexe",
    "population.matchs_sans_public",
    "population.matchs_avec_public",
    "replication.statut",
]


def lire(chemin):
    with open(chemin, encoding="utf-8") as f:
        return json.load(f)


def valeur(fiche, champ):
    v = fiche
    for cle in champ.split("."):
        if not isinstance(v, dict):
            return None
        v = v.get(cle)
    return v


def poser(fiche, champ, val):
    cles = champ.split(".")
    for cle in cles[:-1]:
        fiche = fiche.setdefault(cle, {})
    fiche[cles[-1]] = val


def normaliser(v):
    if isinstance(v, str):
        v = v.strip().lower()
        if v.startswith("https://doi.org/"):
            v = v[len("https://doi.org/"):]
        # « 1 234 » et « 1234 » désignent le même nombre
        sans_espaces = v.replace(" ", "").replace(" ", "").replace(",", "")
        if sans_espaces.isdigit():
            return int(sans_espaces)
        return v
    return v


def sens_par_question(fiche):
    return {r.get("question"): r.get("sens") for r in fiche.get("resultats", [])}


def comparer(id_etude):
    a = lire(BRUTES / f"{id_etude}.a.json")
    b = lire(BRUTES / f"{id_etude}.b.json")
    desaccords = []
    compares = 0

    for champ in CHAMPS:
        compares += 1
        va, vb = valeur(a, champ), valeur(b, champ)
        if normaliser(va) != normaliser(vb):
            desaccords.append({"champ": champ, "agent_a": va, "agent_b": vb})

    sa, sb = sens_par_question(a), sens_par_question(b)
    for question in sorted(set(sa) | set(sb)):
        compares += 1
        if sa.get(question) != sb.get(question):
            desaccords.append({
                "champ": f"resultats.{question}.sens",
                "agent_a": sa.get(question, "question non traitée"),
                "agent_b": sb.get(question, "question non traitée"),
            })

    finale = json.loads(json.dumps(a))
    # On garde la citation de l'agent B à côté de celle de A, pour qu'un humain puisse vérifier.
    citations_b = {r.get("question"): r.get("citation_exacte") for r in b.get("resultats", [])}
    for r in finale.get("resultats", []):
        autre = citations_b.get(r.get("question"))
        if autre and autre != r.get("citation_exacte"):
            r["citation_exacte_agent_b"] = autre

    arbitrage = {}
    chemin_arbitrage = ARBITRAGES / f"{id_etude}.json"
    if chemin_arbitrage.exists():
        arbitrage = lire(chemin_arbitrage)

    restants = []
    for d in desaccords:
        champ = d["champ"]
        if champ in arbitrage:
            choix = arbitrage[champ]
            d["tranche"] = choix
            if champ.startswith("resultats."):
                question = champ.split(".")[1]
                if choix == "question non traitée":
                    # L'humain a jugé que l'étude ne traite pas cette question : on retire la ligne.
                    finale["resultats"] = [r for r in finale["resultats"] if r.get("question") != question]
                else:
                    lignes = [r for r in finale["resultats"] if r.get("question") == question]
                    if not lignes:
                        # Question traitée seulement par l'agent B : on reprend sa ligne.
                        lignes = [json.loads(json.dumps(r)) for r in b["resultats"] if r.get("question") == question]
                        finale["resultats"].extend(lignes)
                    for r in lignes:
                        r["sens"] = choix
            else:
                poser(finale, champ, choix)
        else:
            restants.append(d)

    if not desaccords:
        statut = "accord"
    elif restants:
        statut = "a-trancher"
    else:
        statut = "tranche"

    finale["verification"] = {
        "agents": 2,
        "champs_compares": compares,
        "desaccords": desaccords,
        "statut": statut,
        "commentaire_humain": arbitrage.get("_commentaire"),
    }
    FINALES.mkdir(parents=True, exist_ok=True)
    with open(FINALES / f"{id_etude}.json", "w", encoding="utf-8") as f:
        json.dump(finale, f, ensure_ascii=False, indent=2)
        f.write("\n")
    return statut, compares, desaccords, restants


def main(ids):
    if not ids:
        ids = sorted({p.name.split(".")[0] for p in BRUTES.glob("*.a.json")})
    total_compares = total_desaccords = 0
    for id_etude in ids:
        if not (BRUTES / f"{id_etude}.b.json").exists():
            print(f"{id_etude} : fiche de l'agent B manquante, ignorée")
            continue
        statut, compares, desaccords, restants = comparer(id_etude)
        total_compares += compares
        total_desaccords += len(desaccords)
        print(f"{id_etude} : {statut} ({len(desaccords)} désaccord(s) sur {compares} champs)")
        for d in restants:
            print(f"    à trancher → {d['champ']} : A={d['agent_a']!r}  B={d['agent_b']!r}")
    if total_compares:
        print(f"\nTaux de désaccord entre agents : {total_desaccords}/{total_compares}"
              f" = {100 * total_desaccords / total_compares:.1f} %")


if __name__ == "__main__":
    main(sys.argv[1:])
