# Presentation — MOTKARTA: Stockholms fria matkarta & AI-concierge

> Sammanfattning av presentationsmaterialet (7 slides) som presenterar **MOTKARTA** – från rådata och 18 oberoende källor till Isolation Forest, `HistGradientBoostingRegressor`, Hybrid Vector RAG, Abstention Policy och RAG Triad-evaluering.

---

## Slide 1 — RÅDATA: Stockholms fria matkarta & AI-concierge
- **Problemet:** Dagens plattformar styrs av betald synlighet och algoritmiskt brus.
- **Lösningen:** En oberoende matkarta (3 192 kurerade platser i ML-tabellen / 3 301 publicerade platser i produktion).
- **Metoden:** Noll reklam, fri från kommersiell bias, driven av en *fact-grounded* AI-concierge.

---

## Slide 2 — Dataunderlag & Ingångsvärden (18 Oberoende Källor)
Strikt datatvätt (deduplicering, rensning av kommersiella kedjor) skapar en ren D1-katalog för RAG-ingestering utifrån fyra oberoende källkvarter:
1. **Kvarter 1 (Öppen data):** OpenStreetMap (koordinater, identiteter).
2. **Kvarter 2 (Kommunal tillsyn):** Stockholms Stad Livsmedelskontroll (sanitet & tillsynsregister).
3. **Kvarter 3 (Verifierade guider):** White Guide, Guide Michelin, Specialty Coffee Sweden, Burgerdudes.
4. **Kvarter 4 (Redaktionell granskning):** SvD Krogguiden, DN På Stan m.fl.

---

## Slide 3 — Maskininlärning: Forest-metodiken för "Hidden Gems"
- **Steg 1: Isolation Forest (Anomalidetektering):** Hittar strukturella mönster och separerar ställen med låg mainstream-volym men höga expert- och kvalitetssignaler från den "normala" massan.
- **Steg 2: `HistGradientBoostingRegressor`:**
  - Multisignal-ranking som ersätter rå popularitet.
  - Utvärderad med 5-faldig korsvalidering (OOF-residualer).
  - **Resultat:** Oberoende affärsratio ökade från **95 % till 100 %**.

---

## Slide 4 — RAG-arkitekturen: Concierge Hybrid Retrieval
- **Input:** Användarens avsikt (t.ex. *"familjeägd fransk bistro i Gamla Stan"*).
- **Bana 1 (Vektor/Semantik):** Cloudflare Vectorize (`@cf/baai/bge-m3`, 1 024 dimensioner) fångar upplöst semantisk mening.
- **Bana 2 (Lexikal/Geometri):** Filter för metadata, geografi/strandlinje och lexikala träffar.
- **Fuseringspunkt:** **Reciprocal Rank Fusion (RRF, $k=60$)** sammansmälter de två sökbanorna till en balanserat rankad, oberoende kontext som matas vidare till språkmodellen.

---

## Slide 5 — Tillförlitlighet: Anti-hallucination & Abstention Policy
- **Deterministisk Fact-Grounding:** `Gemma-4-26b-it` med `temperature=0` och `enable_thinking=false`. Tvingad selektion av enbart faktiska ID:n från databasen (strict JSON).
- **Abstention Policy (10 koder):** Formellt svarskontrakt. Om täckning saknas genererar systemet explicita koder som `no_verified_match`, `insufficient_evidence` eller `excluded_chain`.
- **Graciös degradering:** 0 hallucinationer skeppas; vid osäkerhet visas deterministiska faktakort.

---

## Slide 6 — Evalueringssystem: RAG Triad & Mätetal
- **Context Precision:** Systemets förmåga att ranka rätt fakta överst.
- **Context Recall:** Systemets förmåga att hämta in all relevant info.
- **Faithfulness:** Noll hallucination (svaret härleds 100 % från kontexten).
- **Answer Relevance:** Svaret besvarar faktiskt frågan.
- **Verifiering:** 128 benchmark-frågor · 32-call live guardrail-test · 72 automatiserade enhetstester körda för godkänt (VG-krav).

---

## Slide 7 — Resultat: Stockholm, Bord för Bord
1. **Live i produktion:** [motkarta.rynell.org](https://motkarta.rynell.org)
2. **Teknisk Grund:** Avancerad RAG och maskininlärning (Isolation Forests, BGE-M3, Abstention Policies) arbetar i bakgrunden.
3. **Användarupplevelse:** En blixtsnabb, transparent sökupplevelse utan reklam.

> *"Genuin matkultur säkerställs genom öppen data och algoritmisk stringens. En oberoende upptäckt för en ljusare stad."*
