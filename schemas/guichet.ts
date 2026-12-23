/**
 * Le guichet et le scellé (docs/plateforme/conception.md, point 5).
 * - Place : une place de lecture (A, B ou C) d'une étude ; c'est un ticket GitHub, et son état est écrit
 *   dans le corps du ticket par le robot (seul à le modifier).
 * - Reçu : la partie publique d'une lecture sous scellé, envoyée avec elle.
 * - Contrôle serveur : ce que le traitement de confiance a constaté après avoir ouvert le scellé.
 */
import { z } from "zod";
import { DateIso, Identifiant } from "./commun.ts";
import { VERSION_SCHEMA } from "./fiche.ts";

const Compte = z.string().regex(/^[A-Za-z0-9-]+$/, "compte GitHub");
const Horodatage = z.iso.datetime();

export const Reservation = z.object({
  compte: Compte,
  depuis: Horodatage,
  expire: Horodatage,
  prolongee: z.boolean(),
});

export const Place = z.object({
  theme: Identifiant,
  etude: Identifiant,
  place: z.enum(["A", "B", "C"]),
  acces: z.enum(["libre", "payant", "inconnu"]),
  fictif: z.boolean(),
  etat: z.enum(["libre", "reservee", "envoyee", "faite"]),
  reservation: Reservation.nullable(),
  /** Le compte qui a fait cette lecture (gardé même si la place est rouverte, pour la règle « jamais deux lectures »). */
  faite_par: Compte.nullable(),
  /** Comptes dont la lecture pour cette place a été refusée : ils ne peuvent plus lire une autre place de l'étude. */
  anciens: z.array(Compte).default([]),
  /** Comptes dont l'agent n'a pas pu obtenir le texte de l'étude. À partir de 2, l'étude n'est plus proposée. */
  sans_texte: z.array(Compte).default([]),
  /** L'adresse du texte (etudes.yaml, texte_url) au moment de ces échecs : une nouvelle adresse les efface. */
  texte_essaye: z.string().nullable().default(null),
  /** Pour une place C : les points à revoir (clé et question), jamais les réponses de A et B. */
  points: z.array(z.object({ cle: z.string(), libelle: z.string() })).default([]),
  /** Étude sans texte complet connu : elle peut être lue sur son résumé (etudes.yaml, resume_url). */
  resume: z.boolean().default(false),
});

export const Recu = z.object({
  version: z.literal("1"),
  theme: Identifiant,
  etude: Identifiant,
  place: z.enum(["A", "B", "C"]),
  ticket: z.number().int().positive(),
  compte: Compte,
  agent: z.string().min(2),
  modele: z.string().min(2),
  date: DateIso,
  version_consignes: z.string(),
  version_protocole: z.string(),
  version_schema: z.literal(VERSION_SCHEMA),
  /** Ce qui a été lu. Absent des reçus d'avant la version 0.5 de l'outil : texte intégral. */
  texte: z.enum(["integral", "resume-seulement"]).optional(),
  controles_locaux: z.object({
    format: z.literal(true),
    citations_trouvees: z.number().int().min(0),
    citations_total: z.number().int().min(0),
    article: z.enum(["telecharge", "fichier-local"]),
  }),
  /** SHA-256 du texte exact de la lecture avant chiffrement. */
  empreinte: z.string().regex(/^[0-9a-f]{64}$/),
});

export const ControleServeur = z.object({
  statut: z.enum(["acceptee", "en-attente", "refusee"]),
  /** Raisons, sans jamais recopier le contenu de la lecture (elle est encore sous scellé). */
  raisons: z.array(z.string()),
  citations: z.enum(["verifiees-en-ligne", "verifiees-localement", "en-attente"]),
  essais: z.array(Horodatage),
});

export type PlaceT = z.infer<typeof Place>;
export type RecuT = z.infer<typeof Recu>;
export type ControleServeurT = z.infer<typeof ControleServeur>;
