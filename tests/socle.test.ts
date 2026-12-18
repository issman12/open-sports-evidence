import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { Fiche, Lecture } from "../schemas/index.ts";
import { chargerTheme } from "../outils/themes.ts";

const ESSAI = new URL("../themes/essai-etirements/", import.meta.url).pathname;
const fiche = () => JSON.parse(readFileSync(join(ESSAI, "fiches/okafor-2021.json"), "utf8"));

describe("thème d'essai", () => {
  it("est valide et cohérent", () => {
    const { donnees, problemes } = chargerTheme(ESSAI.replace(/\/$/, ""));
    expect(problemes).toEqual([]);
    expect(donnees?.theme.fictif).toBe(true);
    expect(donnees?.fiches).toHaveLength(7);
  });
});

describe("modèle de fiche", () => {
  it("accepte une fiche complète", () => {
    expect(Fiche.safeParse(fiche()).success).toBe(true);
  });

  it("refuse un résultat sans citation", () => {
    const f = fiche();
    delete f.resultats[0].citation;
    expect(Fiche.safeParse(f).success).toBe(false);
  });

  it("refuse une valeur vide : il faut écrire « non-rapporte »", () => {
    const f = fiche();
    f.resultats[0].groupe_a.valeur = "";
    expect(Fiche.safeParse(f).success).toBe(false);
    f.resultats[0].groupe_a.valeur = "non-rapporte";
    expect(Fiche.safeParse(f).success).toBe(true);
  });

  it("une lecture exige sa traçabilité (compte, agent, modèle, versions)", () => {
    const { verification, version_fiche, suivi_anomalies, ...corps } = fiche();
    const lecture = { ...corps, tracabilite: verification.lectures[0] };
    expect(Lecture.safeParse(lecture).success).toBe(true);
    delete lecture.tracabilite.modele;
    expect(Lecture.safeParse(lecture).success).toBe(false);
  });
});

describe("contrôles de cohérence d'un thème", () => {
  const copie = () => {
    const d = join(mkdtempSync(join(tmpdir(), "ose-")), "essai-etirements");
    cpSync(ESSAI, d, { recursive: true });
    return d;
  };

  it("repère une même personne qui a fait deux lectures", () => {
    const d = copie();
    const chemin = join(d, "fiches/okafor-2021.json");
    const f = JSON.parse(readFileSync(chemin, "utf8"));
    f.verification.lectures[1].compte = f.verification.lectures[0].compte;
    writeFileSync(chemin, JSON.stringify(f));
    expect(chargerTheme(d).problemes.map((p) => p.message)).toContain("une même personne a fait deux lectures de cette étude");
  });

  it("repère une question inconnue", () => {
    const d = copie();
    const chemin = join(d, "fiches/okafor-2021.json");
    const f = JSON.parse(readFileSync(chemin, "utf8"));
    f.resultats[0].question = "question-inventee";
    writeFileSync(chemin, JSON.stringify(f));
    expect(chargerTheme(d).problemes.some((p) => p.message.includes("question inconnue"))).toBe(true);
  });
});

describe("schémas JSON exportés", () => {
  it("sont à jour avec les modèles (lancer « npm run schemas » sinon)", () => {
    const publie = JSON.parse(readFileSync(new URL("../schemas/json/fiche.schema.json", import.meta.url), "utf8"));
    const actuel = z.toJSONSchema(Fiche, { io: "input", unrepresentable: "any" });
    expect(publie.properties).toEqual(JSON.parse(JSON.stringify(actuel)).properties);
  });
});
