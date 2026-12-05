# Del 1 – Teoretiska frågor & Självutvärdering (Kunskapskontroll AI)

Detta dokument innehåller besvarade teoretiska frågor för **Del 1** samt **Självutvärdering** i *Kunskapskontroll AI*. Svaren är utformade för att vara koncisa, pedagogiska och matematiskt/teoretiskt precisa.

---

## Del 1 – Teoretiska frågor

### 1. Förklara vad AI, ML respektive DL är och relationen mellan begreppen.
- **Artificiell Intelligens (AI):** Det breda övergripande fältet inom datavetenskap som syftar till att skapa system eller maskiner som efterliknar mänskliga kognitiva funktioner (t.ex. slutledning, problemlösning, mönsterigenkänning och beslutsfattande). Omfattar allt från regelsystem och formell logik till statistiska modeller.
- **Machine Learning (ML):** En delmängd av AI där algoritmer tränas på empiri/data för att upptäcka mönster och göra prediktioner utan att vara explicit förprogrammerade med deterministiska regler för varje specifikt fall.
- **Deep Learning (DL):** En specialiserad delmängd av ML som bygger på djupa artificiella neuronnätverk med många lager (multilayer neural networks, t.ex. CNN, transformer-arkitekturer). Modellerna lär sig automatiskt hierarkiska och abstrakta representationer direkt ur rå ostrukturerad data (text, bild, ljud).
- **Relationen:** De förhåller sig till varandra som koncentriska delmängder: Deep Learning är en delmängd av Machine Learning, som i sin tur är en delmängd av AI ($DL \subset ML \subset AI$).

---

### 2. Julia delar upp sin data i träning och test. På träningsdatan så tränar hon tre modeller: ”Linjär Regression”, ”Lasso regression” och en ”Random Forest modell”. Hur skall hon välja vilken av de tre modellerna hon skall fortsätta använda när hon inte skapat ett explicit ”valideringsdataset”?
- **Metod:** Julia ska implementera **$k$-faldig korsvalidering ($k$-fold cross-validation)** enbart på träningsdatan.
- **Hur det går till:** Träningsmängden delas slumpmässigt in i $k$ delar (t.ex. $k=5$ eller $k=10$). Varje modell tränas $k$ gånger på $k-1$ delar och utvärderas på den kvarvarande delen i rotation.
- **Urval:** Julia beräknar den genomsnittliga valideringsprestandan över alla $k$ folds (t.ex. medel-RMSE) för respektive modell och väljer den modell som uppvisar bäst generaliseringsförmåga.
- **Viktig princip:** Testdatan hålls helt orörd under hela modellvalsprocessen och används först i sista steget för en slutlig, opartisk utvärdering av den valda modellen.

---

### 3. Vad är regressionsproblem? Kan du ge några exempel på modeller som används och potentiella tillämpningsområden?
- **Definition:** Ett övervakat maskininlärningsproblem (supervised learning) där målvariabeln ($Y$) är **kontinuerlig och kvantitativ** (ett reellt tal).
- **Exempel på modeller:**
  - Linjär regression (OLS)
  - Regulariserad regression (Ridge, Lasso, ElasticNet)
  - Trädbaserade modeller (Decision Tree Regressor, Random Forest Regressor)
  - Gradient Boosting (XGBoost, LightGBM, `HistGradientBoostingRegressor`)
  - Neurala nätverk (MLP för regression)
- **Tillämpningsområden:**
  - Fastighetsmarknaden (predicera slutpriser baserat på boyta, geografiskt läge och rumsantal).
  - Energi och miljö (prognostisera elförbrukning per timme baserat på väderdata och historisk last).
  - Mat/gastronomi (estimera ett kontinuerligt kvalitetspoäng/Discovery Score för restauranger baserat på recensioner och certifieringar).

---

### 4. Antag att vi har följande regressionsmodell: $Y = \beta_0 + \beta_1 X + \varepsilon$, vad kallas $Y$, $X$, $\beta_i$ och $\varepsilon$?
- **$Y$:** Beroende variabel (målvariabel, responsvariabel, utfallsvariabel).
- **$X$:** Oberoende variabel (förklarande variabel, prediktor, feature, kovariat).
- **$\beta_i$ ($\beta_0, \beta_1$):** Modellens parametrar / regressionskoefficienter:
  - $\beta_0$: Intercept (skärningspunkten med y-axeln då $X=0$).
  - $\beta_1$: Lutningskoefficient (förändringen i väntevärdet för $Y$ vid en enhets ökning av $X$).
- **$\varepsilon$:** Felterm (residual / slumpmässigt brus; fångar mätfel och oobserverade faktorer som påverkar $Y$).

---

### 5. Hur kan du tolka RMSE och vad används det till?
- **Definition och formel:**
  $$\text{RMSE} = \sqrt{\frac{1}{n} \sum_{i=1}^n (y_i - \hat{y}_i)^2}$$
- **Tolkning:** RMSE (*Root Mean Squared Error*) mäter standardavvikelsen för modellens prediktionsfel (residualer). Det stora pedagogiska värdet är att RMSE uttrycks i **exakt samma enhet som målvariabeln $Y$**, vilket gör det direkt tolkbart som det "typiska" eller genomsnittliga felet modellen gör i sina prediktioner.
- **Användning:** Används som utvärderingsmått och jämförelsemått vid regression. Eftersom felen kvadreras innan summering och rotutdragning straffar RMSE stora enskilda fel betydligt hårdare än exempelvis MAE (Mean Absolute Error).

---

### 6. Vad är klassificeringsproblem? Kan du ge några exempel på modeller som används och potentiella tillämpningsområden?
- **Definition:** Ett övervakat maskininlärningsproblem där målvariabeln ($Y$) är **kategorisk och diskret** (modellen ska förutsäga vilken klass eller kategori en observation tillhör).
- **Exempel på modeller:**
  - Logistisk regression
  - Support Vector Machines (SVM)
  - Random Forest Classifier
  - $k$-Nearest Neighbors ($k$-NN)
  - Naive Bayes
  - Konvolutionsnätverk (CNN för bildklassificering)
- **Tillämpningsområden:**
  - E-posthantering (klassificera inkommande mejl som skräppost/spam eller legitim e-post).
  - Hälso- och sjukvård (diagnosticera om en tumör är godartad eller elakartad utifrån röntgenbilder).
  - Finansiell risk (bedöma om en transaktion är legitim eller ett misstänkt bedrägeri).

---

### 7. Vad är en ”Confusion Matrix”?
- **Definition:** En felmatris / förväxlingsmatris i tabellform som ger en detaljerad sammanställning av en klassificeringsmodells prediktioner jämfört med det faktiska utfallet (facit).
- **Struktur (vid binär klassificering):**
  - **True Positives (TP):** Faktiskt positiva som modellen korrekt predicerade som positiva.
  - **True Negatives (TN):** Faktiskt negativa som modellen korrekt predicerade som negativa.
  - **False Positives (FP / Typ I-fel):** Faktiskt negativa som modellen felaktigt larmade som positiva.
  - **False Negatives (FN / Typ II-fel):** Faktiskt positiva som modellen missade och klassade som negativa.
- Den utgör den matematiska grunden för att beräkna Accuracy, Precision, Recall och $F_1$-score.

---

### 8. Hur definieras Precision? Hur tolkas Precision?
- **Definition:**
  $$\text{Precision} = \frac{\text{TP}}{\text{TP} + \text{FP}}$$
- **Tolkning:** Precision mäter andelen korrekta positiva prediktioner av samtliga fall som modellen klassificerade som positiva.
- **Betydelse i praktiken:** Precision besvarar frågan: *"När modellen påstår att något är positivt, hur pålitlig är den då?"* Hög precision är kritisk när kostnaden för falska larm (FP) är mycket hög (t.ex. spamfilter där legitima och viktiga e-postmeddelanden inte får felklassas som skräppost).

---

### 9. Hur definieras Recall? Hur tolkas Recall?
- **Definition:**
  $$\text{Recall} = \frac{\text{TP}}{\text{TP} + \text{FN}}$$
- **Tolkning:** Recall (även kallat sensitivitet eller träffsäkerhet på positiva klassen) mäter andelen faktiska positiva fall som modellen lyckades fånga upp.
- **Betydelse i praktiken:** Recall besvarar frågan: *"Hur stor andel av de verkliga fallen lyckades vi identifiera?"* Hög recall är avgörande när kostnaden för att missa ett positivt fall (FN) är katastrofal (t.ex. medicinsk cancerscreening eller identifiering av allvarliga säkerhetsbrister).

---

### 10. Göran påstår att datan antingen är ”ordinal” eller ”nominal”. Julia säger att detta måste tolkas. Hon ger ett exempel med att färger såsom {röd, grön, blå} generellt sett inte har någon inbördes ordning (nominal) men om du har en röd skjorta så är du vackrast på festen (ordinal) – vem har rätt?
- **Svar:** **Julia har rätt.**
- **Motivering:** Mätnivåer är inte alltid absoluta, statiska egenskaper i rådata, utan beror på **problemkontexten, domänen och hur variabeln tolkas och operationaliseras**.
- Råa färger är i grunden nominala (kategorier utan inbördes matematisk eller kvalitativ rangordning). Men så fort vi applicerar en domänregel, preferensskala eller prioriteringsordning (t.ex. $Röd > Grön > Blå$ utifrån festklädsel, eller $Röd > Gul > Grön$ som risknivå) införs en transitiv ordningsrelation. Därmed transformeras variabeln kontextuellt till en ordinal skala.

---

### 11. Vad är skillnaden mellan parametrar och hyperparametrar i en maskininlärningsmodell? Ge ett exempel på varje och förklara varför de inte kan optimeras på samma sätt.
- **Parametrar:** Interna koefficienter och vikter som **lärs in och estimeras automatiskt direkt från träningsdatan** under optimeringsprocessen.
  - *Exempel:* Koefficienterna $\beta_0, \beta_1$ i linjär regression eller vikterna och biastermerna i ett neuralt nätverk.
  - *Optimering:* Minimerar förlustfunktionen direkt via analytiska formler (Minsta kvadrat/OLS) eller numerisk gradientnedstigning.
- **Hyperparametrar:** Yttre strukturella inställningar och styrparametrar som **bestäms manuellt innan träningen påbörjas**. De styr själva träningsprocessen och modellens kapacitet.
  - *Exempel:* Trädets maxdjup (`max_depth`) i Random Forest, straffparametern $\alpha$ i Lasso, eller antalet grannar $k$ i $k$-NN.
  - *Varför de inte optimeras på samma sätt:* Om hyperparametrar skulle optimeras direkt på träningsdatan med modellens vanliga förlustfunktion skulle algoritmen alltid välja extremvärden som minimerar träningsfelet (t.ex. obegränsat träd-djup eller $\alpha=0$), vilket leder till total överanpassning. De måste därför optimeras via korsvalidering, grid search eller random search mot separat valideringsdata.

---

### 12. Förklara skillnaden mellan overfitting och underfitting i en maskininlärningsmodell. Beskriv även hur man kan upptäcka respektive åtgärda dem.
- **Underfitting (Hög bias):** Modellen är för enkel eller begränsad för att fånga de faktiska underliggande strukturerna i datan.
  - *Upptäcks:* Låg precision / högt fel på **både** träningsdata och testdata.
  - *Åtgärdas:* Öka modellens komplexitet (t.ex. byt från linjär modell till icke-linjära modeller), addera fler relevanta features, minska regulariseringen.
- **Overfitting (Hög varians):** Modellen anpassar sig för hårt till träningsmängden och memorerar dess slumpmässiga brus och anomalier i stället för att lära sig den generella signalen.
  - *Upptäcks:* Mycket höga resultat på träningsdata men markant sämre prestanda på osedd validerings-/testdata (ett stort generaliseringsgap).
  - *Åtgärdas:* Inför regularisering (L1/L2), samla in mer träningsdata, reducera antalet prediktorer (feature selection / PCA), beskära beslutsträd (*pruning*), använda ensemblemetoder eller införa dropout.

---

### 13. Hur funkar OvO och OvR algoritmerna?
Båda metoderna är strategier för att anpassa naturligt **binära klassificerare** till att hantera **multiklassproblem** ($N > 2$ klasser):
- **One-vs-Rest (OvR) / One-vs-All:**
  - Tränar **$N$ separata modeller** (en per klass).
  - Varje modell tränas att skilja en specifik klass från alla övriga klasser sammanslagna till en negativ klass.
  - Vid klassificering körs alla $N$ modeller och den klass vars modell ger högst sannolikhet eller beslutsvärde väljs.
- **One-vs-One (OvO):**
  - Tränar en binär modell för **varje unikt par av klasser**, vilket ger totalt $\frac{N(N-1)}{2}$ modeller.
  - Modell $(i, j)$ tränas enbart på observationer tillhörande klass $i$ och klass $j$.
  - Vid klassificering körs samtliga modeller och varje modell avlägger en röst på den vinnande klassen. Den klass som erhåller flest majoritetsröster vinner prediktionen.

---

### 14. Vad är intuitionen bakom att regularisera en modell?
- **Intuition:** Att avsiktligt införa en **bestraffning för komplexitet** i målfunktionen för att dämpa modellens flexibilitet och förhindra överanpassning.
- Genom att addera en straffterm proportionell mot koefficienternas storlek (L2 Ridge: $\lambda \sum \beta_j^2$) eller deras absolutbelopp (L1 Lasso: $\lambda \sum |\beta_j|$) tvingas modellen att prioritera generella mönster framför att memorera lokalt brus.
- Man offrar medvetet en liten mängd precision på träningsdatan (ökar bias marginellt) i utbyte mot en drastisk reduktion av variansen, vilket ger en betydligt stabilare och mer generaliserbar modell på ny data.

---

### 15. Vad är Bias-Variance Trade-off?
- **Koncept:** En fundamental avvägning inom övervakad maskininlärning. Det förväntade testfelet för en modell kan matematiskt dekomponeras i tre komponenter:
  $$\text{Total Error} = \text{Bias}^2 + \text{Variance} + \sigma^2 \text{ (Irreducibelt brus)}$$
- **Bias (Felaktiga antaganden):** Fel som uppstår när modellen är för stelbent för att beskriva verkligheten (leder till underfitting).
- **Variance (Känslighet för träningsdata):** Hur mycket modellens skattning fluktuerar om den tränas på ett annat träningsdataset (hög varians leder till overfitting).
- **Avvägningen:** När modellens komplexitet ökar sjunker dess bias medan dess varians stiger. Den optimala modellen ("sweet spot") balanserar dessa två motpoler så att det totala generaliseringsfelet minimeras.

---

### 16. Varför är mer komplexa modeller inte alltid bättre?
1. **Hög risk för överanpassning:** Komplexa modeller har hög flexibilitet och lär sig lätt träningsdatans slumpmässiga brus, vilket ger usel generalisering på verklig produktionsdata.
2. **Brist på tolkbarhet (*Black-box*):** Mycket komplexa modeller (djupa nätverk, stora ensembler) är svåra eller omöjliga att förklara för intressenter och användare, vilket är ett stort problem inom juridik, medicin och affärskritiska miljöer.
3. **Resursineffektivitet & Drift:** De kräver avsevärt mer beräkningskraft, längre träningstid och komplicerad infrastruktur för att servas med låg latens i produktion.
4. **Occams rakkniv:** Om en enklare modell (t.ex. en välformulerad linjär modell) uppnår snarlik prestanda som en komplex modell är den enklare modellen alltid att föredra tack vare stabilitet och transparens.

---

### 17. Kan du kort förklara hur fixa men okända parametrarna $\beta_0, \beta_1, \dots, \beta_p$ skattas med hjälp av MSE?
- **Formulering:** Medelkvadratfelet (MSE) ställs upp som en målfunktion av de okända parametrarna:
  $$\text{MSE}(\beta_0, \dots, \beta_p) = \frac{1}{n} \sum_{i=1}^n \left( y_i - (\beta_0 + \beta_1 x_{i1} + \dots + \beta_p x_{ip}) \right)^2$$
- **Skattningsprincip:** Genom minsta kvadrat-metoden (*Ordinary Least Squares*, OLS) söker vi de parametervärden $\hat{\beta}$ som **minimerar** denna kvadrerade avvikelse mellan faktiska observationer ($y_i$) och modellens prediktioner.
- **Lösning:** Matematiskt beräknas gradienten genom att derivera funktionen partiellt med avseende på varje parameter $\beta_j$, sätta derivatorna till noll och lösa ekvationssystemet (normalekvationerna, analytiskt via $\hat{\beta} = (X^T X)^{-1} X^T y$ eller iterativt via gradientnedstigning).

---

### 18. I frågan ovan, varför används MSE och inte RMSE? Vad är skillnaden?
- **Skillnad:** RMSE är helt enkelt kvadratroten ur MSE ($\text{RMSE} = \sqrt{\text{MSE}}$).
- **Varför MSE används vid optimering:**
  1. *Matematisk enkelhet:* Kvadratrotsfunktionen $\sqrt{\cdot}$ är en strikt monotont växande funktion för icke-negativa tal. Det innebär att den uppsättning $\beta$-koefficienter som minimerar MSE garanterat också minimerar RMSE.
  2. *Beräkningsteknisk fördel:* MSE är en ren andragradsfunktion vars partiella derivator är enkla linjära funktioner. Att derivera RMSE skulle enligt kedjeregeln introducera $\frac{1}{2\sqrt{\text{MSE}}}$, vilket försvårar analytiska lösningar och ökar onödig beräkningsbörda vid optimering utan att förändra optimum.

---

### 19. Vad betyder övervakad respektive oövervakad maskininlärning?
- **Övervakad maskininlärning (*Supervised Learning*):** Träningsdatan består av både indata (features, $X$) och kända korrekta utfall (labels/målvariabler, $y$). Algoritmens mål är att lära sig en funktion $f(X) \approx y$ som kan generaliseras till nya observationer (t.ex. regression och klassificering).
- **Oövervakad maskininlärning (*Unsupervised Learning*):** Träningsdatan består enbart av indata ($X$) utan några fördefinierade etiketter eller facit. Algoritmens mål är att på egen hand upptäcka underliggande strukturer, dolda mönster, naturliga grupperingar eller anomalier i datan (t.ex. $k$-means klustring, PCA och Isolation Forest).

---

### 20. Vad är prediktions- respektive konfidensintervall? Vilket intervall är bredast och varför?
- **Konfidensintervall:** Skattar osäkerheten kring **det genomsnittliga väntevärdet** för $Y$ givet ett visst värde på $X$ ($E[Y|X]$). Det svarar på: *"Var ligger det sanna medelvärdet för populationen med en viss konfidensgrad?"*
- **Prediktionsintervall:** Skattar osäkerheten för **en specifik framtida enskild observation** av $Y$ givet $X$. Det svarar på: *"Inom vilket intervall kommer nästa enskilda observation att hamna?"*
- **Vilket intervall är bredast?** **Prediktionsintervallet är alltid bredare.**
- **Varför:**
  - Konfidensintervallet behöver enbart ta hänsyn till osäkerheten i skattningen av själva regressionslinjens parametrar (modellens osäkerhet).
  - Prediktionsintervallet måste ta hänsyn till **både** osäkerheten i modellskattningen **och** den naturliga slumpmässiga variationen/bruset ($\varepsilon$) hos den enskilda observationen:
    $$\text{Var}(\text{Prediktionsfel}) = \text{Var}(\hat{y}) + \sigma^2_{\varepsilon}$$
  Eftersom $\sigma^2_{\varepsilon} > 0$ adderas ytterligare varians, vilket gör intervallet oundvikligen bredare.

---

## Självutvärdering (Kunskapskontroll AI)

Detta avsnitt besvarar de tre obligatoriska självutvärderingsfrågorna inför bedömning och examination.

---

### 1. Har något varit utmanande i kursen/kunskapskontrollerna? Om ja, hur har du hanterat det?
Den enskilt största utmaningen i projektet har varit att **bygga en RAG-arkitektur som i praktiken eliminerar hallucinationer och kommersiell snedvridning**, snarare än att bara skapa en enkel textwrapper runt ett API. Rå restaurangdata är kraftigt skevfördelad med mycket brus och franchisekedjor.

Jag hanterade detta genom ett tvådelat metodologiskt angreppssätt:
1. **Klassisk ML som förbehandlings- och kvalitetsfilter:** Jag tillämpade *Isolation Forest* i [`notebooks/01_eda_and_data_quality.ipynb`](../notebooks/01_eda_and_data_quality.ipynb) för att isolera genuina dolda pärlor som positiva anomalier, samt tränade en *HistGradientBoostingRegressor* med 5-faldig korsvalidering i [`notebooks/02_baselines_scoring_and_ltr.ipynb`](../notebooks/02_baselines_scoring_and_ltr.ipynb) för att vikta oberoende kvalitetssignaler (White Guide, tillsynsrapporter) framför rå popularitet.
2. **Strikt syntes och formell avböjning (Abstention Policy):** För själva RAG-systemet kombinerade jag hybrid retrieval via *Reciprocal Rank Fusion ($k=60$)* med strikt JSON-baserad fact-ID-selektion i språkmodellen. Jag implementerade en taxonomi med 10 explicita avböjningsorsaker (`insufficient_evidence`, `excluded_chain`, `out_of_bounds` etc.), vilket säkerställer att systemet avböjer kontrollerat och visar verifierad grunddata i stället för att gissa eller hallucinera.

---

### 2. Vilket betyg anser du att du ska ha och varför?
Jag anser att mitt arbete uppfyller samtliga kriterier för **Väl Godkänt (VG)**.

**Motivering:**
- **Del 1 (Teori):** Samtliga 20 teoretiska frågor har besvarats utförligt med korrekta matematiska härledningar och begreppstolkningar ovan.
- **Del 2 (RAG & Affärstillämpning):** Projektet uppfyller inte bara baskraven för en fungerande RAG-chattbot utan adresserar en verklig, skarp affärsutmaning (oberoende upptäckt på [motkarta.rynell.org](https://motkarta.rynell.org)). Koden är modulär, välkommenterad och fullt reproducerbar.
- **Klassisk ML & Anomaliidentifiering för Hidden Gems:** Mitt val att tillämpa *Isolation Forest* ([`notebooks/01_eda_and_data_quality.ipynb`](../notebooks/01_eda_and_data_quality.ipynb)) för att lyfta fram positiva anomalier – det vill säga genuina "dolda pärlor" (*Hidden Gems*) med exceptionellt höga kvalitetssignaler trots låg volym av mainstream-recensioner. Detta visar hur oövervakad maskininlärning och anomalidetektering aktivt kan användas för att lösa ett affärsproblem och berika RAG-databasen bortom naiv popularitetssortering.
- **Genomtänkta och motiverade val (VG-krav):** Alla tekniska val (från embeddings med `@cf/baai/bge-m3` och RRF med $k=60$, till val av förlustfunktioner, hyperparametrar och gradient-boostade trädmodeller med 5-faldig korsvalidering) är empiriskt motiverade och jämförda mot baslinjer i fyra körbara notebooks.
- **Evalueringssystem (Kärnkrav för VG):** Jag har utvecklat ett heltäckande evalueringsramverk baserat på **RAG Triad / RAGAS** (*Context Precision*, *Context Recall*, *Faithfulness*, *Answer Relevance*). Detta stöds av ett benchmark med 128 annoterade frågor, 32 guardrail-analyser, 72 automatiserade enhetstester (55 Python + 17 Node) samt latens-SLA per delsteg.

---

### 3. Något du vill lyfta fram till Terese?
Jag vill särskilt lyfta fram hur projektet **knyter ihop kursens två huvuddelar: klassisk maskininlärning och modern generativ AI**. I stället för att låta RAG-lösningen stå isolerad fungerar klassisk ensemblemetodik och anomalidetektering som ett aktivt filter för att styra vad som faktiskt hamnar i vektordatabasen.

- **Human-in-the-Loop (HITL) och bakomliggande admin-dashboard:**
  För att säkerställa högsta möjliga dataintegritet och förhindra att kommersiella kedjor eller felaktiga datapunkter passerar obemärkt genom automatiserade pipelines har jag byggt en intern admin-dashboard för MOTKARTA. Denna fungerar som ett praktiskt *Human-in-the-Loop*-lager där avvikelser från Isolation Forest, gränsfall vid deduplicering och nya kvalitetsrapporter kan auditeras, flaggas och korrigeras manuellt innan data slutgiltigt vektoriseras och görs sökbar i Concierge. Detta illustrerar hur AI-automatisering och mänsklig domänexpertis samverkar för att skapa ett pålitligt och transparent produktionssystem.

![MOTKARTA Human-in-the-Loop Admin Dashboard — Review Queue, Duplicates & ML Transparency](../figures/08_admin_hitl_dashboard.png)

All kod, data och dokumentation finns tillgänglig i mitt publika GitHub-repo (`tompat1/motkarta-ml-rag-exam`). Där kan alla diagram, mätresultat och notebooks granskas direkt i webbläsaren, eller reproduceras lokalt via ett enda verifieringskommando (`bash scripts/verify_exam.sh`). Lösningen finns även i skarp produktionsdrift på **https://motkarta.rynell.org**.
