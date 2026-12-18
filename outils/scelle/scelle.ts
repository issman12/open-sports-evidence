/**
 * Le scellé des lectures (docs/plateforme/conception.md, point 5.4), avec age (bibliothèque officielle
 * « typage », de l'auteur d'age) : la lecture est chiffrée avec la clé publique du projet avant l'envoi,
 * et seul le traitement de confiance, qui détient la clé secrète, peut l'ouvrir.
 *
 * Le fichier chiffré est au format texte « armored » d'age : il se lit aussi avec l'outil age officiel.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { armor, Decrypter, Encrypter, generateX25519Identity, identityToRecipient } from "age-encryption";

/** Clé publique du projet, versionnée dans le dépôt. */
export const CHEMIN_CLE_PUBLIQUE = join("cles", "lectures.age.pub");
/** Nom du secret GitHub Actions qui contient la clé secrète. */
export const SECRET_CLE = "OSE_AGE_SECRET_KEY";

export function empreinte(texte: string): string {
  return createHash("sha256").update(texte, "utf8").digest("hex");
}

export function lireClePublique(racine = process.cwd()): string {
  const cle = readFileSync(join(racine, CHEMIN_CLE_PUBLIQUE), "utf8").split("\n").map((l) => l.trim()).find((l) => l.startsWith("age1"));
  if (!cle) throw new Error(`${CHEMIN_CLE_PUBLIQUE}: no age public key found`);
  return cle;
}

/** Vrai si la clé secrète correspond bien à la clé publique du dépôt (sinon aucune lecture ne s'ouvrirait). */
export async function clesAssorties(cleSecrete: string, clePublique: string): Promise<boolean> {
  return (await identityToRecipient(cleSecrete.trim())) === clePublique.trim();
}

export async function sceller(texte: string, clePublique: string): Promise<string> {
  const e = new Encrypter();
  e.addRecipient(clePublique);
  return armor.encode(await e.encrypt(texte));
}

export async function ouvrir(scelle: string, cleSecrete: string): Promise<string> {
  const d = new Decrypter();
  d.addIdentity(cleSecrete.trim());
  return await d.decrypt(armor.decode(scelle), "text");
}

/** Nouvelle paire de clés (pour les tests, ou pour la mise en service du projet). */
export async function nouvellesCles(): Promise<{ secrete: string; publique: string }> {
  const secrete = await generateX25519Identity();
  return { secrete, publique: await identityToRecipient(secrete) };
}
