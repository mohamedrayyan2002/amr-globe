
'use strict';

/* ============================================================================
   AMR-GLOBE V2 — SCIENTIFIC, EPIDEMIOLOGICAL & IPC KNOWLEDGE BASE (data.js)
   ============================================================================ */

const HISTORICAL_FRAMEWORKS = {
  WHO_2024: {
    id: 'WHO_2024',
    label: 'WHO BPPL 2024',
    badge: 'WHO BPPL 2024',
    description: 'Updated May 2024 WHO list (15 bacterial families: 4 Critical, 7 High, 4 Medium + C. difficile IPC module).'
  },
  WHO_2017: {
    id: 'WHO_2017',
    label: 'WHO BPPL 2017',
    badge: 'WHO BPPL 2017 (Historical)',
    description: 'First WHO Priority Pathogens List (Feb 2017): P. aeruginosa in Critical; includes H. pylori, Campylobacter & VRSA.'
  },
  ESKAPE_2008: {
    id: 'ESKAPE_2008',
    label: 'ESKAPE Classic (2008)',
    badge: 'ESKAPE (Rice, 2008)',
    description: 'Landmark 2008 IDSA nosocomial framework (E. faecium, S. aureus, K. pneumoniae, A. baumannii, P. aeruginosa, Enterobacter).'
  }
};

const PATHOGEN_CLASSES = {
  BACTERIA: {
    id: 'BACTERIA',
    label: 'Bacteria',
    typingLabel: 'Sequence Types (STs) / Lineages',
    markersLabel: 'Resistance / Virulence Genes',
    drugsLabel: 'Resistant Antibiotics',
    txLabel: 'Evidence-Based Treatments'
  },
  FUNGI: {
    id: 'FUNGI',
    label: 'Fungi (WHO FPPL)',
    typingLabel: 'Genomic Clades / Lineages',
    markersLabel: 'Resistance Genes / Mutations',
    drugsLabel: 'Resistant Antifungals',
    txLabel: 'Recommended Antifungal Regimens'
  },
  VIRUSES: {
    id: 'VIRUSES',
    label: 'Viruses (Epidemic & IPC)',
    typingLabel: 'Clades / Variants / Genotypes',
    markersLabel: 'Key Mutations / Antigens',
    drugsLabel: 'Immune / Drug Escape Profile',
    txLabel: 'Antivirals, Vaccines & Supportive Care'
  },
  PARASITES: {
    id: 'PARASITES',
    label: 'Parasites (Endemic & AMR)',
    typingLabel: 'Species / Lineages / Genotypes',
    markersLabel: 'Resistance & Diagnostic Markers',
    drugsLabel: 'Drug Resistance Profile',
    txLabel: 'Antiparasitic & Vector Control'
  }
};

const IPC_REF_URLS = {
  WHO_CRO: 'https://www.who.int/publications/i/item/9789241550178',
  WHO_TB: 'https://iris.who.int/handle/10665/311259',
  WHO_FPPL: 'https://www.who.int/publications/i/item/9789240060241',
  WHO_STI: 'https://www.who.int/health-topics/sexually-transmitted-infections',
  WHO_VHF: 'https://www.who.int/health-topics/ebola-virus-disease',
  WHO_MALARIA: 'https://www.who.int/health-topics/malaria',
  WHO_LEISH: 'https://www.who.int/health-topics/leishmaniasis',
  CDC_ISO: 'https://www.cdc.gov/infection-control/hcp/isolation-precautions/index.html',
  IDSA_AMR: 'https://www.idsociety.org/practice-guideline/amr-guidance/'
};

const GENES_DATA = {
  // Bacterial AMR & Virulence
  'blaOXA-23': { title: 'blaOXA-23', geneClass: 'Ambler Class D Carbapenemase (CHDL)', mechanism: 'Hydrolyzes carbapenems and penicillins via serine active-site catalysis.', inhibitors: 'Resistant to clavulanate/tazobactam/avibactam; sulbactam-durlobactam restores activity.', mobility: 'Tn2006 / Tn2008 transposons in A. baumannii.', note: 'Predominant CRAB carbapenemase globally and across Libyan/North African ICUs.' },
  'blaOXA-24': { title: 'blaOXA-24 / blaOXA-40', geneClass: 'Ambler Class D Carbapenemase', mechanism: 'Confers high-level meropenem/imipenem resistance.', inhibitors: 'Susceptible to durlobactam combination.', mobility: 'Plasmid-borne in A. baumannii ST25.', note: 'Linked to biofilm persistence on ICU ventilators.' },
  'blaOXA-58': { title: 'blaOXA-58', geneClass: 'Ambler Class D Carbapenemase', mechanism: 'Carbapenem hydrolysis amplified by ISAba3 promoters.', inhibitors: 'Inhibited by durlobactam.', mobility: 'Plasmids in A. baumannii ST78.', note: 'Common in Mediterranean CRAB outbreaks.' },
  'blaOXA-94': { title: 'blaOXA-94 / blaOXA-51-like', geneClass: 'Intrinsic Class D Oxacillinase', mechanism: 'Chromosomal oxacillinase upregulated by ISAba1.', inhibitors: 'Amplifies carbapenem resistance alongside NDM.', mobility: 'Chromosomal clonal marker (ST85/ST2/ST1).', note: 'Useful marker for A. baumannii lineage assignment.' },
  'blaOXA-48': { title: 'blaOXA-48 / blaOXA-181', geneClass: 'Ambler Class D Carbapenemase', mechanism: 'Hydrolyzes penicillins & carbapenems; spares 3GC unless ESBL present.', inhibitors: 'Inhibited by avibactam; NOT by vaborbactam, relebactam, or EDTA.', mobility: 'IncL/M & IncX3 plasmids.', note: 'Endemic across North Africa, Mediterranean & Middle East.' },
  'blaOXA-1': { title: 'blaOXA-1', geneClass: 'Ambler Class D Oxacillinase', mechanism: 'Compromises piperacillin-tazobactam & amoxicillin-clavulanate.', inhibitors: 'Poorly inhibited by tazobactam/clavulanate.', mobility: 'Co-located with blaCTX-M-15 on IncFII plasmids.', note: 'Common in E. coli ST131.' },
  'blaOXA-494': { title: 'blaOXA-494', geneClass: 'Ambler Class D β-Lactamase', mechanism: 'Extended-spectrum beta-lactam hydrolysis in P. aeruginosa.', inhibitors: 'Variable avibactam inhibition.', mobility: 'Class 1 integrons in ST244.', note: 'Co-occurs with VIM-2 in CRPA.' },
  'blaKPC': { title: 'blaKPC (KPC-2 / KPC-3)', geneClass: 'Ambler Class A Carbapenemase', mechanism: 'Hydrolyzes penicillins, cephalosporins, aztreonam & carbapenems.', inhibitors: 'Inhibited by avibactam, vaborbactam & relebactam.', mobility: 'Tn4401 transposon in K. pneumoniae ST258/ST11.', note: 'KPC-3 variants can cause ceftazidime-avibactam resistance.' },
  'blaNDM': { title: 'blaNDM (NDM-1 / NDM-5)', geneClass: 'Ambler Class B Metallo-β-Lactamase', mechanism: 'Zinc-dependent hydrolysis of all beta-lactams EXCEPT aztreonam.', inhibitors: 'Inhibited by EDTA; NOT by avibactam/vaborbactam/relebactam.', mobility: 'IncX3/IncF plasmids (Tn125).', note: 'Treat with Ceftazidime-avibactam + Aztreonam or Cefiderocol.' },
  'blaVIM': { title: 'blaVIM (VIM-2)', geneClass: 'Ambler Class B Metallo-β-Lactamase', mechanism: 'Hydrolyzes carbapenems & cephalosporins; spares aztreonam.', inhibitors: 'Refractory to avibactam/tazobactam.', mobility: 'Class 1 integrons in P. aeruginosa ST235/ST111.', note: 'Leading carbapenemase in Mediterranean CRPA.' },
  'blaIMP': { title: 'blaIMP (IMP-1)', geneClass: 'Ambler Class B MBL', mechanism: 'Zinc-dependent cleavage of carbapenems.', inhibitors: 'Refractory to serine BLIs.', mobility: 'Integrons in CRPA/CRE.', note: 'Detected via eCIM/EDTA synergy.' },
  'blaGES': { title: 'blaGES (GES-5 / GES-11)', geneClass: 'Ambler Class A ESBL / Carbapenemase', mechanism: 'GES-5 hydrolyzes carbapenems.', inhibitors: 'Partially inhibited by avibactam.', mobility: 'Class 1 integrons in ST235/ST25.', note: 'Often missed by standard 5-gene PCR panels.' },
  'blaCTX-M': { title: 'blaCTX-M (-15 / -14 / -27 / -65)', geneClass: 'Ambler Class A ESBL', mechanism: 'Hydrolyzes 3rd/4th-gen cephalosporins & aztreonam.', inhibitors: 'Inhibited by avibactam & clavulanate; spares carbapenems.', mobility: 'IncF plasmids & pESI megaplasmids.', note: 'Most prevalent ESBL family worldwide.' },
  'blaTEM': { title: 'blaTEM-1', geneClass: 'Ambler Class A Penicillinase', mechanism: 'Hydrolyzes ampicillin/amoxicillin.', inhibitors: 'Inhibited by clavulanate & sulbactam.', mobility: 'Tn3/Tn2 transposons.', note: 'Main mechanism of BL+ H. influenzae ampicillin resistance.' },
  'blaSHV': { title: 'blaSHV (SHV-12 / SHV-28)', geneClass: 'Ambler Class A β-Lactamase', mechanism: 'Variant SHVs act as ESBLs.', inhibitors: 'Inhibited by clavulanate & avibactam.', mobility: 'Chromosomal/plasmid in K. pneumoniae.', note: 'Co-circulates with CTX-M.' },
  'blaCMY': { title: 'blaCMY-2', geneClass: 'Ambler Class C Plasmid AmpC', mechanism: 'Hydrolyzes penicillins, 3GCs & cefoxitin.', inhibitors: 'Resistant to clavulanate; inhibited by avibactam.', mobility: 'IncI1/IncA/C One-Health plasmids.', note: 'Links human and poultry AMR chains.' },
  'blaPER': { title: 'blaPER-1', geneClass: 'Ambler Class A ESBL', mechanism: 'Strong ceftazidime/cefepime hydrolysis; can elevate cefiderocol MICs.', inhibitors: 'Inhibited by avibactam.', mobility: 'ISPa12 transposons in CRAB ST25.', note: 'Monitor cefiderocol MIC when present.' },
  'blaADC': { title: 'blaADC', geneClass: 'Intrinsic Class C AmpC', mechanism: 'Upregulated by ISAba1 causing cephalosporin resistance.', inhibitors: 'Inhibited by durlobactam/avibactam.', mobility: 'Chromosomal core in A. baumannii.', note: 'Synergizes with OXA-23.' },
  'armA': { title: 'armA / rmtB / rmtD', geneClass: '16S rRNA Methyltransferase', mechanism: 'Methylates 16S rRNA conferring pan-aminoglycoside resistance.', inhibitors: 'No clinical inhibitors.', mobility: 'MDR plasmids alongside blaNDM/OXA-23.', note: 'Marker of high-risk CRAB/CRE/CRPA.' },
  'mcr-1': { title: 'mcr-1', geneClass: 'Mobile Colistin Resistance', mechanism: 'Modifies lipid A reducing polymyxin binding.', inhibitors: 'Requires broth microdilution AST.', mobility: 'IncI2/IncX4 plasmids.', note: 'One-Health colistin resistance determinant.' },
  'mecA': { title: 'mecA (SCCmec)', geneClass: 'Altered PBP2a', mechanism: 'Ultra-low affinity for nearly all beta-lactams.', inhibitors: 'Ceftaroline/ceftobiprole retain affinity.', mobility: 'SCCmec cassettes (I–XIV).', note: 'Defining MRSA determinant.' },
  'vanA': { title: 'vanA / vanB', geneClass: 'Glycopeptide Target Remodeling', mechanism: 'Replaces D-Ala-D-Ala with D-Ala-D-Lac.', inhibitors: 'vanA resists vanc+teico; vanB spares teicoplanin.', mobility: 'Tn1546/Tn1549 in E. faecium & VRSA.', note: 'Also mediates rare VRSA via Tn1546 transfer.' },
  'lukS-PV': { title: 'lukS-PV / lukF-PV (PVL)', geneClass: 'Pore-Forming Leukocidin', mechanism: 'Lyses neutrophils causing necrotizing SSTI/pneumonia.', inhibitors: 'Suppressed by linezolid/clindamycin.', mobility: 'Phage φSa2 in ST80/ST8/ST30.', note: 'Key North African/European CA-MRSA marker.' },
  'tst': { title: 'tst / ACME', geneClass: 'Superantigen / Colonization Element', mechanism: 'TSST-1 cytokine storm; ACME skin fitness.', inhibitors: 'Blunted by linezolid/clindamycin.', mobility: 'SaPI / ACME elements.', note: 'Clonal virulence marker.' },
  'fusB': { title: 'fusB / fusC', geneClass: 'Fusidic Acid Protection', mechanism: 'Protects EF-G from fusidic acid.', inhibitors: 'Confers fusidic acid resistance.', mobility: 'SCCfus/plasmids in ST80/ST30.', note: 'Signature of North African ST80 MRSA.' },
  'optrA': { title: 'optrA / cfr', geneClass: 'Oxazolidinone Resistance', mechanism: 'Protects ribosomes / methylates 23S rRNA.', inhibitors: 'Compromises linezolid.', mobility: 'Plasmids in VRE ST203/ST78.', note: 'Critical linezolid-R VRE alert.' },
  'rpoB': { title: 'rpoB (RRDR)', geneClass: 'RNA Polymerase β-Subunit', mechanism: 'Blocks rifampicin binding in 81-bp RRDR.', inhibitors: 'Primary Xpert MTB/RIF target.', mobility: 'Chromosomal SNPs in M. tuberculosis.', note: 'Triggers BPaLM/BPaL MDR-TB regimen.' },
  'katG': { title: 'katG / inhA / embB / pncA', geneClass: 'First-Line TB Resistance Loci', mechanism: 'Blocks INH activation or alters EMB/PZA targets.', inhibitors: 'Detected via WHO WGS/LPA.', mobility: 'Chromosomal SNPs in M. tuberculosis.', note: 'Defines MDR-TB alongside rpoB.' },
  'rv0678': { title: 'rv0678 / eis', geneClass: 'Bedaquiline Efflux / Aminoglycoside', mechanism: 'Derepresses MmpS5-MmpL5 efflux pump.', inhibitors: 'Threatens WHO Group A bedaquiline.', mobility: 'Chromosomal mutations in TB.', note: 'Priority WGS surveillance locus.' },
  'gyrA': { title: 'gyrA / parC (QRDR)', geneClass: 'DNA Gyrase / Topo IV Alteration', mechanism: 'Reduces fluoroquinolone binding.', inhibitors: 'Causes ciprofloxacin/moxifloxacin failure.', mobility: 'Chromosomal QRDR mutations.', note: 'Key across Typhi, Shigella, Campylobacter, Gonococcus.' },
  'qnr': { title: 'qnrS1 / qnrB19', geneClass: 'PMQR Pentapeptide Protein', mechanism: 'Shields DNA gyrase from quinolones.', inhibitors: 'Promotes high-level QRDR selection.', mobility: 'IncY/ColE plasmids.', note: 'Co-carried with CTX-M-15 in XDR Typhi.' },
  'acrB': { title: 'acrB (R717Q)', geneClass: 'RND Azithromycin Efflux', mechanism: 'Pumps azithromycin out of S. Typhi.', inhibitors: 'Compromises last oral drug for XDR typhoid.', mobility: 'Chromosomal SNP.', note: 'Emerging South Asian typhoid alert.' },
  'penA': { title: 'penA-60.001 (Mosaic PBP2)', geneClass: 'Altered PBP2 (Gonococcus)', mechanism: 'Reduces ceftriaxone & cefixime affinity.', inhibitors: 'Causes clinical ceftriaxone failure.', mobility: 'Natural transformation.', note: 'Sentinel marker for XDR gonorrhea.' },
  '23S rRNA': { title: '23S rRNA (A2059G / A2143G)', geneClass: 'Ribosomal 50S Target Mutation', mechanism: 'Blocks macrolide binding (azithromycin in gonorrhea; clarithromycin in H. pylori).', inhibitors: 'High-level macrolide failure.', mobility: 'Chromosomal rrn operons.', note: 'Major failure driver in H. pylori & gonorrhea.' },
  'erm': { title: 'erm(B) / erm(A) / erm(C)', geneClass: '23S rRNA Methyltransferase', mechanism: 'MLSB resistance to macrolides & clindamycin.', inhibitors: 'Perform D-test for inducible resistance.', mobility: 'Tn916/Tn917 transposons.', note: 'Prevalent in GAS, GBS, S. pneumoniae & MRSA.' },
  'mef': { title: 'mef(A) / mef(E) / msr(D)', geneClass: 'Macrolide Efflux Pump', mechanism: 'Active efflux of 14/15-membered macrolides.', inhibitors: 'Spares clindamycin.', mobility: 'MEGA element / Tn1207.1.', note: 'Co-occurs with erm(B) in ST320.' },
  'mph(A)': { title: 'mph(A)', geneClass: 'Macrolide Phosphotransferase', mechanism: 'Inactivates azithromycin in enterics.', inhibitors: 'Causes azithromycin failure in Shigella.', mobility: 'pKSR100 plasmids.', note: 'Hallmark of XDR Shigella.' },
  'pbp': { title: 'pbp1a / pbp2b / pbp2x', geneClass: 'Altered PBPs (Streptococci)', mechanism: 'Lowers penicillin affinity in pneumococcus & PRGBS.', inhibitors: 'BLIs add no benefit.', mobility: 'Transformation / point mutations.', note: 'Check meningitis breakpoints.' },
  'ftsI': { title: 'ftsI (PBP3)', geneClass: 'Altered PBP3 (H. influenzae)', mechanism: 'Defines BLNAR ampicillin/amox-clav resistance.', inhibitors: 'Unaffected by clavulanate.', mobility: 'Chromosomal mutations.', note: '3GC remains active.' },
  'oprD': { title: 'oprD / ampR / mexZ / exoU', geneClass: 'CRPA Permeability & Cytotoxin', mechanism: 'oprD loss blocks imipenem; exoU causes acute necrosis.', inhibitors: 'Non-MBL CRPA often responds to ceftolozane-tazobactam.', mobility: 'Chromosomal + T3SS.', note: 'exoU+ ST235/ST357 carry high mortality.' },
  'hvgA': { title: 'hvgA / speA / ybtS / rmpA / iucA', geneClass: 'High-Risk Virulence Determinants', mechanism: 'Meningeal invasion (hvgA), toxic shock (speA), hypermucoviscosity/siderophores (rmpA/iucA).', inhibitors: 'Predict invasive severity.', mobility: 'Virulence islands / hybrid plasmids.', note: 'Tracked alongside AMR in IPC.' },
  'tcdA': { title: 'tcdA / tcdB / cdtA (C. difficile)', geneClass: 'Clostridial Toxins A, B & Binary Toxin', mechanism: 'Glucosylates Rho GTPases disrupting colonic epithelial tight junctions.', inhibitors: 'Spores resist alcohol hand rub!', mobility: 'PaLoc & CdtLoc chromosomal loci.', note: 'Requires soap-and-water + sporicidal bleach IPC.' },
  'cmeABC': { title: 'cmeABC / RE-cmeABC (Campylobacter)', geneClass: 'Multidrug RND Efflux Pump', mechanism: 'Super-efflux variant confers high-level fluoroquinolone & macrolide resistance.', inhibitors: 'Synergizes with gyrA T86I.', mobility: 'Chromosomal horizontal transfer.', note: 'Dominant poultry-human zoonotic AMR driver.' },
  // Fungal Markers
  'ERG11': { title: 'ERG11 (Y132F / K143R / VF125AL)', geneClass: 'Lanosterol 14α-Demethylase Mutation', mechanism: 'Alters azole-binding site conferring fluconazole/voriconazole resistance.', inhibitors: 'Echinocandins remain first-line for C. auris.', mobility: 'Clonal mutations across C. auris Clades I–IV.', note: 'Present in >90% of C. auris isolates.' },
  'FKS1': { title: 'FKS1 (S639F / S639P)', geneClass: '1,3-β-D-Glucan Synthase Hotspot', mechanism: 'Confers echinocandin (caspofungin/micafungin) resistance in Candida.', inhibitors: 'Leaves only Amphotericin B or investigational agents.', mobility: 'Chromosomal hotspot-1 mutations.', note: 'Urgent pan-resistant C. auris IPC alert.' },
  'cyp51A': { title: 'cyp51A (TR34/L98H, TR46/Y121F)', geneClass: 'Aspergillus Azole Target & Promoter Repeat', mechanism: 'Tandem promoter repeat + point mutation drives pan-azole resistance.', inhibitors: 'Switch to liposomal Amphotericin B.', mobility: 'Environmental agricultural fungicide selection.', note: 'Major threat in hematology/transplant wards.' },
  'CDR1': { title: 'CDR1 / MDR1 / ERG3', geneClass: 'Fungal Azole Efflux & Bypass', mechanism: 'Overexpression of ABC/MFS efflux pumps or sterol pathway bypass.', inhibitors: 'Causes clinical fluconazole failure in C. albicans.', mobility: 'Transcriptional gain-of-function mutations.', note: 'Monitored in recurrent candidemia.' },
  // Viral Markers
  'GP / VP35': { title: 'GP (Glycoprotein) / VP35 / NP', geneClass: 'Filovirus Entry & Innate Immune Antagonist', mechanism: 'GP mediates NPC1 endosomal entry; VP35 blocks host interferon signaling.', inhibitors: 'Targeted by monoclonal antibodies (Inmazeb / Ebanga).', mobility: 'Zoonotic spillover (bats) -> intense human contact chains.', note: 'BSL-4 agent requiring strict VHF PPE & safe burial.' },
  'Spike RBD': { title: 'Spike RBD / ORF1ab (Mpro)', geneClass: 'Coronavirus Entry & Protease Target', mechanism: 'RBD mutations drive antibody escape; Mpro is target of nirmatrelvir.', inhibitors: 'Evolving RBD reduces older mAb efficacy; nirmatrelvir remains broadly active.', mobility: 'RNA polymerase variants (Omicron sublineages, MERS DPP4).', note: 'Tracked via global GISAID/WHO genomic surveillance.' },
  'HA / NA': { title: 'HA (H1/H3/H5) / NA (H275Y) / PA', geneClass: 'Influenza Surface Antigens & Neuraminidase', mechanism: 'Antigenic shift/drift in HA; NA H275Y confers oseltamivir resistance.', inhibitors: 'Baloxavir (PA inhibitor) retains activity against H275Y.', mobility: 'Segmented RNA reassortment (avian/swine/human).', note: 'Monitor H5N1 PB2 E627K mammalian adaptation markers.' },
  'F-protein': { title: 'RSV Fusion (F) Protein', geneClass: 'Pneumovirus Entry Glycoprotein', mechanism: 'Mediates host-cell syncytia formation; target of nirsevimab & vaccines.', inhibitors: 'Rare site-Ø mutations can affect mAb binding.', mobility: 'RSV-A and RSV-B seasonal clades.', note: 'Major driver of NICU & pediatric bronchiolitis outbreaks.' },
  'NS5A / RT': { title: 'HBV RT (rtM204V/I) / HCV NS5A-NS5B', geneClass: 'Viral Polymerase / Replication Complex', mechanism: 'rtM204V causes lamivudine resistance; NS5A RASs lower DAA efficacy.', inhibitors: 'Tenofovir (HBV) & pangenotypic sofosbuvir-velpatasvir (HCV) have high resistance barriers.', mobility: 'Bloodborne/parenteral healthcare & needle exposure.', note: 'Universal blood-safety & safe-injection IPC priority.' },
  'F13L': { title: 'OPG057 (F13L) / Clade Ib Markers', geneClass: 'Orthopoxvirus Envelope Phospholipase', mechanism: 'Target of tecovirimat; mutations confer tecovirimat resistance.', inhibitors: 'Monitor clinical failure in immunocompromised patients.', mobility: 'Clade I (higher severity) vs Clade IIb.', note: 'Requires Contact + Airborne/Droplet IPC in hospitals.' },
  // Parasitic Markers
  'Pfkelch13': { title: 'Pfkelch13 (C580Y / R561H / A675V)', geneClass: 'Artemisinin Partial Resistance Marker', mechanism: 'Alters ring-stage hemoglobin endocytosis, delaying artemisinin clearance.', inhibitors: 'Threatens ACT partner drugs globally (emerging in East Africa).', mobility: 'P. falciparum chromosomal propeller-domain SNPs.', note: 'WHO priority malaria molecular surveillance marker.' },
  'Pfcrt': { title: 'Pfcrt (K76T) / Pfmdr1 / dhfr-dhps', geneClass: 'Antimalarial Transporter & Antifolate Mutations', mechanism: 'Effluxes chloroquine from digestive vacuole; dhfr/dhps confer SP resistance.', inhibitors: 'Renders chloroquine ineffective for P. falciparum.', mobility: 'Chromosomal resistance haplotypes.', note: 'Guides national antimalarial policy.' },
  'kDNA / ITS1': { title: 'kDNA / ITS1 / Miltefosine Transporter (LdMT)', geneClass: 'Leishmania Diagnostic & Drug Resistance Loci', mechanism: 'kDNA/ITS1 enable species PCR (L. major/tropica/infantum); LdMT mutations cause miltefosine resistance.', inhibitors: 'Pentavalent antimonial & miltefosine resistance reported.', mobility: 'Sandfly (Phlebotomus) vector cycles in North Africa/MENA.', note: 'L. major & L. tropica are major endemic burdens in Libya.' },
  'SAG1': { title: 'B1 / SAG1 / dhfr-ts (Toxoplasma)', geneClass: 'Apicomplexan Diagnostic & Antifolate Loci', mechanism: 'Conserved PCR targets for congenital/CNS toxoplasmosis diagnosis.', inhibitors: 'Rare dhfr polymorphisms.', mobility: 'Fecal oocysts (felids) & tissue cysts (undercooked meat).', note: 'Critical screening in pregnancy & transplant recipients.' },
  'SmSULT': { title: 'SmSULT-OR / Praziquantel TRPM', geneClass: 'Schistosoma Drug Sensitivity Locus', mechanism: 'Oxamniquine activation / TRPM channel mediates praziquantel action.', inhibitors: 'Reduced praziquantel susceptibility monitored in mass-treatment zones.', mobility: 'Freshwater snail (Biomphalaria/Bulinus) intermediate hosts.', note: 'Mass drug administration + WASH/snail control.' }
};

function lookupGeneInfo(rawGene) {
  if (!rawGene) return null;
  const clean = rawGene.trim();
  if (GENES_DATA[clean]) return GENES_DATA[clean];
  const l = clean.toLowerCase();
  const rules = [
    ['blaoxa-23', 'blaOXA-23'], ['blaoxa-66', 'blaOXA-94'], ['blaoxa-69', 'blaOXA-94'], ['blaoxa-94', 'blaOXA-94'],
    ['blaoxa-24', 'blaOXA-24'], ['blaoxa-40', 'blaOXA-24'], ['blaoxa-58', 'blaOXA-58'],
    ['blaoxa-48', 'blaOXA-48'], ['blaoxa-181', 'blaOXA-48'], ['blaoxa-1', 'blaOXA-1'], ['blaoxa-494', 'blaOXA-494'],
    ['blakpc', 'blaKPC'], ['blandm', 'blaNDM'], ['blavim', 'blaVIM'], ['blaimp', 'blaIMP'], ['blages', 'blaGES'],
    ['blactx-m', 'blaCTX-M'], ['blatem', 'blaTEM'], ['blashv', 'blaSHV'], ['blacmy', 'blaCMY'],
    ['blaper', 'blaPER'], ['blaadc', 'blaADC'], ['arma', 'armA'], ['rmtb', 'armA'], ['rmtd', 'armA'],
    ['mcr', 'mcr-1'], ['meca', 'mecA'], ['luks-pv', 'lukS-PV'], ['pvl', 'lukS-PV'], ['tst', 'tst'], ['acme', 'tst'],
    ['fusb', 'fusB'], ['fusc', 'fusB'], ['vana', 'vanA'], ['vanb', 'vanA'], ['optra', 'optrA'], ['cfr', 'optrA'],
    ['rpob', 'rpoB'], ['katg', 'katG'], ['inha', 'katG'], ['embb', 'katG'], ['pnca', 'katG'],
    ['rv0678', 'rv0678'], ['eis', 'rv0678'], ['gyra', 'gyrA'], ['parc', 'gyrA'], ['qnr', 'qnr'], ['acrb', 'acrB'],
    ['pena', 'penA'], ['23s rrna', '23S rRNA'], ['erm(', 'erm'], ['mef(', 'mef'], ['msr(', 'mef'], ['mph(a)', 'mph(A)'],
    ['pbp', 'pbp'], ['ftsi', 'ftsI'], ['oprd', 'oprD'], ['ampr', 'oprD'], ['mexz', 'oprD'], ['exou', 'oprD'],
    ['hvga', 'hvgA'], ['spea', 'hvgA'], ['ybts', 'hvgA'], ['rmpa', 'hvgA'], ['iuca', 'hvgA'], ['kfu', 'hvgA'],
    ['tcda', 'tcdA'], ['tcdb', 'tcdA'], ['cmeabc', 'cmeABC'],
    ['erg11', 'ERG11'], ['fks1', 'FKS1'], ['cyp51a', 'cyp51A'], ['cdr1', 'CDR1'], ['mdr1', 'CDR1'], ['erg3', 'CDR1'],
    ['vp35', 'GP / VP35'], ['gp', 'GP / VP35'], ['spike', 'Spike RBD'], ['rbd', 'Spike RBD'], ['mpro', 'Spike RBD'],
    ['ha', 'HA / NA'], ['h275y', 'HA / NA'], ['f-protein', 'F-protein'], ['ns5a', 'NS5A / RT'], ['rtm204', 'NS5A / RT'], ['f13l', 'F13L'],
    ['pfkelch13', 'Pfkelch13'], ['pfcrt', 'Pfcrt'], ['pfmdr1', 'Pfcrt'], ['kdna', 'kDNA / ITS1'], ['its1', 'kDNA / ITS1'], ['ldmt', 'kDNA / ITS1'],
    ['sag1', 'SAG1'], ['smsult', 'SmSULT']
  ];
  for (let i = 0; i < rules.length; i++) {
    if (l.includes(rules[i][0])) return GENES_DATA[rules[i][1]];
  }
  return {
    title: clean,
    geneClass: 'Molecular Surveillance Marker',
    mechanism: 'Associated with antimicrobial resistance, antigenic escape, or clonal virulence.',
    inhibitors: 'Verify clinical impact via phenotypic AST / reference guidelines.',
    mobility: 'Chromosomal locus or mobile genetic element.',
    note: 'Use CARD or Google links below for allelic variant curation.'
  };
}

/* ============================================================================
   DRUGS KNOWLEDGE BASE (CLICKABLE ANTIBIOTICS / ANTIFUNGALS / ANTIVIRALS)
   ============================================================================ */
const DRUGS_DATA = {
  'Sulbactam-durlobactam': { drugClass: 'β-Lactam / Diazabicyclooctane BLI', mechanism: 'Sulbactam inhibits A. baumannii PBP1/3; durlobactam protects sulbactam from Class A/C/D OXA enzymes.', caveat: 'Preferred IDSA 2024 agent for CRAB (often combined with a carbapenem); inactive against NDM MBL producers.' },
  'Cefiderocol': { drugClass: 'Siderophore Cephalosporin', mechanism: 'Binds ferric iron and enters via bacterial iron-transport channels, bypassing porin loss & efflux.', caveat: 'Active against CRAB, MBL-producing CRE (NDM/VIM), and CRPA; monitor MICs if blaPER-1 or NDM co-expressed.' },
  'Ceftazidime-avibactam': { drugClass: '3GC + Diazabicyclooctane BLI', mechanism: 'Avibactam inhibits Class A (KPC/ESBL), Class C (AmpC), and Class D (OXA-48) enzymes.', caveat: 'Inactive alone against MBLs (NDM/VIM/IMP) — MUST combine with Aztreonam for MBL-CRE.' },
  'Aztreonam': { drugClass: 'Monobactam', mechanism: 'Stable against Class B Metallo-β-Lactamases (NDM/VIM/IMP), though hydrolyzed by ESBLs/AmpC/KPC.', caveat: 'Paired with Ceftazidime-avibactam (or formulated as Aztreonam-avibactam) for NDM-producing Enterobacterales.' },
  'Meropenem-vaborbactam': { drugClass: 'Carbapenem + Boronic Acid BLI', mechanism: 'Potent activity against KPC-producing Enterobacterales (including some CZA-resistant KPC-3 variants).', caveat: 'Inactive against OXA-48 and MBLs (NDM/VIM); adjust dose for renal impairment.' },
  'Ceftolozane-tazobactam': { drugClass: 'Antipseudomonal Cephalosporin + BLI', mechanism: 'High stability against P. aeruginosa AmpC hyperexpression, OprD loss, and MexAB efflux.', caveat: 'Preferred for non-MBL DTR P. aeruginosa (e.g., ST175); inactive against VIM/IMP/NDM carbapenemases.' },
  'Meropenem': { drugClass: 'Carbapenem β-Lactam', mechanism: 'Broad-spectrum bactericidal PBP inhibition; stable against ESBLs and AmpC.', caveat: 'Reserve for ESBL bacteremia/meningitis or XDR typhoid; monitor seizure risk & renal dosing.' },
  'Vancomycin': { drugClass: 'Glycopeptide', mechanism: 'Binds D-Ala-D-Ala peptidoglycan precursors inhibiting cell wall synthesis in Gram-positives.', caveat: 'Requires AUC/MIC (400–600) therapeutic drug monitoring to prevent nephrotoxicity; ineffective for VRE.' },
  'Linezolid': { drugClass: 'Oxazolidinone', mechanism: 'Inhibits 50S ribosomal 23S rRNA initiation complex; suppresses bacterial toxin production (PVL/SpeA).', caveat: '100% oral bioavailability; monitor CBC weekly for thrombocytopenia (>14 days) and serotonin syndrome.' },
  'Daptomycin': { drugClass: 'Cyclic Lipopeptide', mechanism: 'Calcium-dependent depolarization of Gram-positive cytoplasmic membranes.', caveat: 'Inactivated by pulmonary surfactant (NEVER use for pneumonia); high-dose 8–12 mg/kg used for VRE/MRSA BSI.' },
  'BPaLM': { drugClass: 'WHO All-Oral 6-Month RR/MDR-TB Regimen', mechanism: 'Bedaquiline + Pretomanid + Linezolid + Moxifloxacin targeting ATP synthase, cell wall & protein synthesis.', caveat: 'Monitor QTc interval (bedaquiline/moxifloxacin), optic/peripheral neuropathy & CBC (linezolid).' },
  'Azithromycin': { drugClass: 'Azalide Macrolide', mechanism: 'Binds 50S ribosomal subunit; high intracellular & tissue concentration.', caveat: 'Key oral agent for fluoroquinolone-R / XDR S. Typhi and Campylobacter; monitor QTc prolongation.' },
  'Ceftriaxone': { drugClass: '3rd-Generation Cephalosporin', mechanism: 'Bactericidal PBP inhibition with excellent CSF penetration.', caveat: 'First-line for severe gonorrhea (500 mg–1 g IM), meningitis (S. pneumoniae/Hib), and iNTS/Shigella.' },
  'Fidaxomicin': { drugClass: 'Narrow-Spectrum Macrocyclic Antibiotic', mechanism: 'Inhibits C. difficile RNA polymerase with minimal disruption to protective commensal gut flora.', caveat: 'Preferred IDSA/ESCMID agent over oral vancomycin to lower C. difficile recurrence.' },
  'Caspofungin': { drugClass: 'Echinocandin Antifungal (also Micafungin / Anidulafungin)', mechanism: 'Inhibits 1,3-β-D-glucan synthase in the fungal cell wall.', caveat: 'First-line empiric and targeted therapy for Candida auris and invasive candidiasis.' },
  'Voriconazole': { drugClass: 'Triazole Antifungal', mechanism: 'Inhibits fungal CYP51 (lanosterol 14α-demethylase).', caveat: 'First-line for invasive aspergillosis (unless cyp51A TR34/L98H azole-R); requires TDM & LFT monitoring.' },
  'Liposomal Amphotericin B': { drugClass: 'Polyene Antifungal / Antileishmanial', mechanism: 'Binds ergosterol forming membrane pores causing rapid fungal/leishmanial cell death.', caveat: 'Salvage for azole-R Aspergillus, pan-R C. auris, and preferred therapy for visceral Leishmaniasis; monitor K+/Mg2+/Cr.' },
  'Nirmatrelvir-ritonavir': { drugClass: 'SARS-CoV-2 Mpro Protease Inhibitor', mechanism: 'Blocks viral main protease (3CLpro) halting SARS-CoV-2 replication.', caveat: 'Strong CYP3A4 drug-drug interactions via ritonavir booster; start within 5 days of symptom onset.' },
  'Oseltamivir': { drugClass: 'Influenza Neuraminidase Inhibitor', mechanism: 'Blocks viral release from infected respiratory cells.', caveat: 'Start within 48h of onset; H275Y NA mutation confers resistance (switch to Baloxavir).' },
  'Inmazeb / Ebanga': { drugClass: 'Anti-Ebola Monoclonal Antibodies', mechanism: 'Neutralize Zaire ebolavirus surface glycoprotein (GP) preventing host cell entry.', caveat: 'WHO/FDA-recommended specific therapeutics shown to significantly reduce Zaire Ebola mortality.' },
  'Artemether-lumefantrine': { drugClass: 'Artemisinin-based Combination Therapy (ACT)', mechanism: 'Rapid parasite clearance by artemisinin paired with long-acting lumefantrine.', caveat: 'Monitor parasite clearance time where Pfkelch13 mutations are emerging.' },
  'Miltefosine': { drugClass: 'Oral Antileishmanial Alkylphosphocholine', mechanism: 'Disrupts Leishmania membrane signaling and induces apoptosis-like cell death.', caveat: 'Teratogenic (strict contraception required in females of childbearing potential).' }
};

function lookupDrugInfo(rawDrug) {
  if (!rawDrug) return null;
  const clean = rawDrug.split('(')[0].trim();
  const keys = Object.keys(DRUGS_DATA);
  for (let i = 0; i < keys.length; i++) {
    if (clean.toLowerCase().includes(keys[i].toLowerCase()) || keys[i].toLowerCase().includes(clean.toLowerCase())) {
      return { name: rawDrug, ...DRUGS_DATA[keys[i]] };
    }
  }
  return {
    name: rawDrug,
    drugClass: 'Antimicrobial / Therapeutic Agent',
    mechanism: 'Targeted pharmacologic agent evaluated against resistant phenotypes per local AST.',
    caveat: 'Verify renal/hepatic dosing, drug interactions, and local susceptibility breakpoints before administration.'
  };
}

/* ============================================================================
   PATHOGENS DATA (BACTERIA [2024/2017/2008] + FUNGI + VIRUSES + PARASITES)
   ============================================================================ */
const PATHOGENS_DATA = [
  // ==================== BACTERIA ====================
  {
    id: 'abaumannii-crab', pathogenClass: 'BACTERIA', name: 'Acinetobacter baumannii',
    phenotype: 'Carbapenem-resistant (CRAB)',
    frameworks: { WHO_2024: 'CRITICAL', WHO_2017: 'CRITICAL', ESKAPE_2008: 'CRITICAL' },
    aliases: ['crab', 'acinetobacter', 'baumannii', 'اسينيتوباكتر'],
    riskSummary: 'WHO Critical (2017 & 2024) | ESKAPE | BSL-2',
    spreadMetric: 'High nosocomial ICU outbreak potential (R_eff >1.5 in ICUs)',
    endemicRegions: 'Global ICUs; heavy burden in Mediterranean, North Africa (Libya, Egypt, Tunisia), Asia & Latin America.',
    searchQuery: '("Acinetobacter baumannii") AND ("carbapenem" OR "CRAB" OR "OXA-23" OR "OXA-24")',
    transmission: 'Contact spread via contaminated ICU surfaces, ventilators, water traps & HCW hands.',
    setting: 'ICUs, burn units, ventilator-associated pneumonia (VAP) & trauma/BSI.',
    cfr: '30–55% all-cause mortality in ICU VAP/BSI',
    riskFactors: 'Mechanical ventilation, prolonged ICU stay, prior carbapenems, central lines, burn wounds.',
    surveillanceMethods: 'BMD colistin/sulbactam AST; mCIM/PCR (OXA-23/24/NDM); Pasteur/Oxford MLST & cgMLST.',
    ipc: {
      isolation: 'Contact Precautions + Single Room / Cohorting',
      measures: 'Dedicated equipment; daily 2% CHG ICU bathing; daily & terminal 1,000–5,000 ppm hypochlorite (or H2O2 vapor); cohort staff during outbreaks; clear only after negative discharge/environmental cleaning.',
      referenceKey: 'WHO_CRO', referenceLabel: 'WHO CRE/CRAB/CRPA Guidelines & CDC HICPAC'
    },
    sts: [
      { code: 'ST2 (IC-II)', genes: ['blaOXA-23', 'blaOXA-66', 'armA', 'blaADC'], resistantTo: ['Meropenem', 'Imipenem', 'Ciprofloxacin', 'Amikacin'], treatments: ['Sulbactam-durlobactam (preferred)', 'Cefiderocol', 'High-dose Ampicillin-sulbactam + Polymyxin'], notes: 'Predominant international clone II in Libyan ICUs (Tripoli/Benghazi) and globally; armA confers pan-aminoglycoside resistance.' },
      { code: 'ST1 (IC-I)', genes: ['blaOXA-23', 'blaNDM-1', 'blaOXA-69'], resistantTo: ['Meropenem', 'Imipenem', 'Piperacillin-tazobactam', 'Gentamicin'], treatments: ['Sulbactam-durlobactam (verify NDM)', 'Cefiderocol', 'Ampicillin-sulbactam + Polymyxin'], notes: 'Historic IC-I clone linked to conflict trauma & hospital spread in North Africa and Middle East.' },
      { code: 'ST20 (IC-I)', genes: ['blaOXA-23', 'blaOXA-69', 'blaADC'], resistantTo: ['Meropenem', 'Imipenem', 'Ceftazidime'], treatments: ['Sulbactam-durlobactam', 'Cefiderocol'], notes: 'IC-I sublineage reported in clinical surveillance from Libya and Gulf states.' },
      { code: 'ST25 (IC-VII)', genes: ['blaOXA-24/40', 'blaPER-1', 'blaGES-11'], resistantTo: ['Meropenem', 'Imipenem', 'Cefepime', 'Levofloxacin'], treatments: ['Sulbactam-durlobactam', 'Cefiderocol'], notes: 'High biofilm/desiccation tolerance; reported in Tripoli, Southern Europe & Latin America.' },
      { code: 'ST78 (IC-VI)', genes: ['blaOXA-58', 'blaOXA-23', 'blaCTX-M-115'], resistantTo: ['Meropenem', 'Imipenem', 'Ceftriaxone'], treatments: ['Sulbactam-durlobactam', 'Cefiderocol'], notes: 'Mediterranean hospital clone driven by blaOXA-58 and blaOXA-23.' },
      { code: 'ST85', genes: ['blaNDM-1', 'blaOXA-94', 'armA'], resistantTo: ['Meropenem', 'Imipenem', 'Sulbactam-durlobactam (NDM+)'], treatments: ['Cefiderocol (AST-guided)', 'High-dose Ampicillin-sulbactam + Polymyxin'], notes: 'Emerging NDM-1 CRAB clone across North Africa and Mediterranean referral corridors.' }
    ]
  },
  {
    id: 'enterobacterales-cre', pathogenClass: 'BACTERIA', name: 'Enterobacterales',
    phenotype: 'Carbapenem-resistant (CRE — K. pneumoniae, E. coli)',
    frameworks: { WHO_2024: 'CRITICAL', WHO_2017: 'CRITICAL', ESKAPE_2008: 'CRITICAL' },
    aliases: ['cre', 'klebsiella', 'kpc', 'ndm', 'oxa-48', 'كليبسيلا', 'كاربابينيم'],
    riskSummary: 'WHO Critical (2017 & 2024) | ESKAPE | BSL-2',
    spreadMetric: 'Rapid hospital & plasmid-mediated GI colonization spread',
    endemicRegions: 'Global tertiary hospitals; KPC (Americas/S. Europe), OXA-48/NDM (North Africa, Libya, MENA, S. Asia).',
    searchQuery: '("Enterobacterales" OR "Klebsiella pneumoniae" OR "Escherichia coli" OR "Enterobacter") AND ("carbapenem-resistant" OR "CRE" OR "KPC" OR "NDM" OR "OXA-48")',
    transmission: 'Nosocomial contact, colonized GI tract, duodenoscopes & inter-facility transfer.',
    setting: 'ICUs, hematology/oncology, transplant wards & NICUs.',
    cfr: '25–45% mortality in CRE bacteremia',
    riskFactors: 'GI colonization, prior carbapenems/3GCs, ICU stay, mechanical ventilation, indwelling catheters.',
    surveillanceMethods: 'Rectal screening; mCIM/eCIM + CARBA-5 lateral flow; MLST & WGS plasmid tracking.',
    ipc: {
      isolation: 'Contact Precautions + Single Room / Geographic Cohorting',
      measures: 'Active rectal screening of ICU/high-risk admissions & contacts; dedicated equipment/staff; strict endoscope reprocessing; daily CHG bathing; sink-drain hygiene & 1,000 ppm bleach terminal cleaning.',
      referenceKey: 'WHO_CRO', referenceLabel: 'WHO CRE Guidelines & CDC CRE Toolkit'
    },
    sts: [
      { code: 'ST258 (K. pneumoniae)', genes: ['blaKPC-2', 'blaKPC-3', 'blaSHV-12'], resistantTo: ['Meropenem', 'Ertapenem', 'Ceftazidime'], treatments: ['Ceftazidime-avibactam', 'Meropenem-vaborbactam', 'Cefiderocol'], notes: 'Classic pandemic KPC clone in North America & Southern Europe.' },
      { code: 'ST11 (K. pneumoniae)', genes: ['blaKPC-2', 'blaNDM-1', 'rmtB', 'rmpA'], resistantTo: ['Meropenem', 'Imipenem', 'Amikacin'], treatments: ['Ceftazidime-avibactam (KPC)', 'Ceftazidime-avibactam + Aztreonam (NDM)', 'Cefiderocol'], notes: 'Dominant in Asia and reported in Tripoli University Hospital; acquires hypervirulence plasmids.' },
      { code: 'ST147 (K. pneumoniae)', genes: ['blaNDM-1', 'blaNDM-5', 'blaOXA-48', 'blaCTX-M-15'], resistantTo: ['Meropenem', 'Ceftazidime-avibactam (MBL+)'], treatments: ['Ceftazidime-avibactam + Aztreonam', 'Cefiderocol'], notes: 'Strongly established in Libya, Tunisia, Egypt, Mediterranean Europe & South Asia.' },
      { code: 'ST101 (K. pneumoniae)', genes: ['blaOXA-48', 'blaNDM-1', 'ybtS', 'kfu'], resistantTo: ['Meropenem', 'Ertapenem', 'Ciprofloxacin'], treatments: ['Ceftazidime-avibactam (OXA-48)', 'Ceftazidime-avibactam + Aztreonam'], notes: 'Major North African CRE clone reported in Tripoli, Benghazi & Tunisia.' },
      { code: 'ST383 (K. pneumoniae)', genes: ['blaOXA-48', 'blaNDM-5', 'rmpA', 'iucA'], resistantTo: ['Meropenem', 'Imipenem', 'Ceftazidime-avibactam'], treatments: ['Ceftazidime-avibactam + Aztreonam', 'Cefiderocol'], notes: 'MENA/Mediterranean hybrid-plasmid clone combining OXA-48 + NDM-5 + hypervirulence.' },
      { code: 'ST167 / ST410 (E. coli)', genes: ['blaNDM-5', 'blaOXA-181', 'blaCMY-2', 'mcr-1'], resistantTo: ['Meropenem', 'Ertapenem', 'Ciprofloxacin'], treatments: ['Ceftazidime-avibactam + Aztreonam', 'Cefiderocol'], notes: 'High-risk CRE E. coli clones bridging community and hospitals.' }
    ]
  },
  {
    id: 'enterobacterales-3gcre', pathogenClass: 'BACTERIA', name: 'Enterobacterales (3GC-R)',
    phenotype: '3rd-gen cephalosporin-resistant (ESBL-E / AmpC-E)',
    frameworks: { WHO_2024: 'CRITICAL', WHO_2017: 'CRITICAL' },
    aliases: ['esbl', 'e. coli', 'escherichia coli', 'ctx-m', 'ايكولاي'],
    riskSummary: 'WHO Critical (2017 & 2024) | #1 Global AMR Mortality Burden',
    spreadMetric: 'High community & nosocomial fecal-oral / One-Health spread',
    endemicRegions: 'Ubiquitous globally; highest ESBL prevalence in South Asia, MENA, Africa & Latin America.',
    searchQuery: '("Enterobacterales" OR "Escherichia coli" OR "Klebsiella pneumoniae") AND ("ESBL" OR "extended-spectrum beta-lactamase" OR "third-generation cephalosporin" OR "CTX-M")',
    transmission: 'Fecal-oral route, community carriage, contaminated food/water & hospital contact.',
    setting: 'Community UTIs/bacteremia, NICUs & medical/surgical wards.',
    cfr: '10–25% in ESBL bacteremia',
    riskFactors: 'Prior 3GC/fluoroquinolones, recurrent UTIs, catheters, international travel, NICU prematurity.',
    surveillanceMethods: 'Combination disk synergy (± clavulanate); blaCTX-M/AmpC PCR; MLST & WGS.',
    ipc: {
      isolation: 'Contact Precautions (especially ESBL K. pneumoniae & NICU/ICU outbreaks)',
      measures: 'Antimicrobial stewardship limiting empiric 3GCs; strict ABHR hand hygiene; active NICU screening during clusters; dedicated toileting/diaper disposal.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC HICPAC & ESCMID MDR-GNB Guidelines'
    },
    sts: [
      { code: 'ST131 (E. coli)', genes: ['blaCTX-M-15', 'blaCTX-M-27', 'blaOXA-1', 'gyrA'], resistantTo: ['Ceftriaxone', 'Cefotaxime', 'Ciprofloxacin', 'TMP-SMX'], treatments: ['Meropenem (BSI)', 'Nitrofurantoin / Fosfomycin (UTI)'], notes: 'Global pandemic uropathogenic clone (H30Rx), highly prevalent in Libya, Europe & Americas.' },
      { code: 'ST307 (K. pneumoniae)', genes: ['blaCTX-M-15', 'blaTEM-1', 'qnrB1'], resistantTo: ['Ceftriaxone', 'Cefepime', 'Ciprofloxacin'], treatments: ['Meropenem', 'Carbapenem-sparing step-down if AST-proven'], notes: 'Expanding ESBL K. pneumoniae precursor to CRE outbreaks.' },
      { code: 'ST15 (K. pneumoniae)', genes: ['blaCTX-M-15', 'blaSHV-28', 'blaOXA-1'], resistantTo: ['Ceftriaxone', 'Piperacillin-tazobactam', 'Ciprofloxacin'], treatments: ['Meropenem'], notes: 'Major hospital/NICU ESBL outbreak clone across Africa and Europe.' },
      { code: 'ST38 (E. coli)', genes: ['blaCTX-M-14', 'blaCTX-M-15', 'blaOXA-48'], resistantTo: ['Ceftriaxone', 'Cefuroxime', 'TMP-SMX'], treatments: ['Meropenem (invasive)', 'Fosfomycin (cystitis)'], notes: 'One-Health clone bridging poultry, wastewater & human UTIs.' },
      { code: 'ST648 (E. coli)', genes: ['blaCTX-M-15', 'blaCMY-2', 'mcr-1'], resistantTo: ['Ceftriaxone', 'Cefoxitin', 'Ciprofloxacin'], treatments: ['Meropenem', 'Fosfomycin'], notes: 'Zoonotic-human generalist ESBL/AmpC clone.' }
    ]
  },
  {
    id: 'mtb-rr', pathogenClass: 'BACTERIA', name: 'Mycobacterium tuberculosis',
    phenotype: 'Rifampicin-resistant (RR-TB / MDR-TB)',
    frameworks: { WHO_2024: 'CRITICAL' },
    aliases: ['tb', 'tuberculosis', 'mdr-tb', 'rr-tb', 'السل', 'الدرن'],
    riskSummary: 'WHO Critical (Added 2024) | BSL-3 Airborne',
    spreadMetric: 'Airborne household & congregate transmission (~400k cases/yr)',
    endemicRegions: 'High burden in E. Europe, Central/S./S.E. Asia, Sub-Saharan Africa & migration hubs.',
    searchQuery: '("Mycobacterium tuberculosis") AND ("rifampicin-resistant" OR "RR-TB" OR "MDR-TB" OR "rpoB")',
    transmission: 'Airborne droplet nuclei (<5 µm) via coughing/sneezing in active pulmonary disease.',
    setting: 'Households, prisons, congregate shelters & TB clinics.',
    cfr: '15–30% treated RR-TB; ~50% if untreated/XDR',
    riskFactors: 'Incomplete TB therapy, MDR-TB contact, HIV co-infection, incarceration, migration.',
    surveillanceMethods: 'Xpert MTB/RIF Ultra / LPA; MGIT phenotypic DST; WGS WHO mutation catalog.',
    ipc: {
      isolation: 'Airborne Precautions (AIIR Negative Pressure ≥12 ACH)',
      measures: 'Fit-tested N95/FFP2 respirators; surgical mask on patient in transit; rapid cough triage; upper-room UVGI; discontinue isolation only after effective therapy + sputum smear/clinical response.',
      referenceKey: 'WHO_TB', referenceLabel: 'WHO Consolidated TB IPC Guidelines (2019/2022)'
    },
    sts: [
      { code: 'Lineage 2 (Beijing)', genes: ['rpoB', 'katG', 'gyrA', 'rv0678'], resistantTo: ['Rifampicin', 'Isoniazid', 'Fluoroquinolones'], treatments: ['BPaLM', 'BPaL (if FQ-R)'], notes: 'Hypervirulent lineage with heightened MDR/pre-XDR propensity in Eurasia.' },
      { code: 'Lineage 4 (Euro-American)', genes: ['rpoB', 'katG', 'embB'], resistantTo: ['Rifampicin', 'Isoniazid', 'Ethambutol'], treatments: ['BPaLM'], notes: 'Predominates across North Africa (Maghreb), Europe & Americas.' },
      { code: 'Lineage 3 (CAS / Delhi)', genes: ['rpoB', 'katG', 'gyrA'], resistantTo: ['Rifampicin', 'Isoniazid', 'Amikacin'], treatments: ['BPaLM'], notes: 'Prevalent in South Asia, East Africa & Middle East.' },
      { code: 'Lineage 1 (Indo-Oceanic)', genes: ['rpoB', 'katG', 'inhA'], resistantTo: ['Rifampicin', 'Isoniazid', 'Ethionamide'], treatments: ['BPaLM'], notes: 'Common in SE Asia & Indian Ocean rim.' },
      { code: 'Lineage 2.2.1 (Central Asian XDR)', genes: ['rpoB', 'katG', 'gyrA', 'rv0678'], resistantTo: ['Rifampicin', 'Moxifloxacin', 'Bedaquiline (rv0678)'], treatments: ['Individualized WGS-guided Delamanid/Linezolid regimen'], notes: 'Emerging XDR clade requiring rv0678 WGS surveillance.' }
    ]
  },
  {
    id: 'enterobacter-eskape', pathogenClass: 'BACTERIA', name: 'Enterobacter spp.',
    phenotype: 'Carbapenem / AmpC-resistant (ESKAPE 2008)',
    frameworks: { ESKAPE_2008: 'CRITICAL' },
    aliases: ['enterobacter', 'cloacae', 'eskape'],
    riskSummary: 'ESKAPE (2008) | Included in WHO Enterobacterales (2017/2024)',
    spreadMetric: 'Moderate-to-high ICU nosocomial & NICU outbreak spread',
    endemicRegions: 'Global hospital ICUs and neonatal wards.',
    searchQuery: '("Enterobacter cloacae" OR "Enterobacter hormaechei" OR "Enterobacter spp") AND ("carbapenem" OR "AmpC" OR "NDM" OR "VIM")',
    transmission: 'Nosocomial contact, contaminated IV fluids/endoscopes & gut colonization.',
    setting: 'ICUs, neonatal units & surgical wards.',
    cfr: '15–30% in carbapenem-resistant bacteremia',
    riskFactors: 'Broad-spectrum cephalosporins (derepressing chromosomal AmpC), ICU devices, prematurity.',
    surveillanceMethods: 'mCIM/eCIM; carbapenemase PCR (NDM/VIM/OXA-48/KPC); hsp60 & MLST (ST78/ST171).',
    ipc: {
      isolation: 'Contact Precautions + Single Room / Cohorting (CRE/CR-Enterobacter)',
      measures: 'Avoid 3GC monotherapy in serious Enterobacter infections; sterile IV compounding; NICU hand hygiene & active screening in outbreaks.',
      referenceKey: 'WHO_CRO', referenceLabel: 'WHO CRE/CRO Guidelines & CDC HICPAC'
    },
    sts: [
      { code: 'ST78 (E. hormaechei)', genes: ['blaCTX-M-15', 'blaOXA-48', 'blaNDM-1'], resistantTo: ['Ceftriaxone', 'Cefoxitin', 'Meropenem (if CPE)'], treatments: ['Cefiderocol', 'Ceftazidime-avibactam + Aztreonam (MBL)', 'Meropenem (AmpC-only)'], notes: 'Global high-risk nosocomial E. cloacae complex clone.' },
      { code: 'ST171', genes: ['blaKPC-3', 'blaNDM-1'], resistantTo: ['Meropenem', 'Ertapenem', 'Ceftazidime'], treatments: ['Ceftazidime-avibactam (KPC)', 'Meropenem-vaborbactam'], notes: 'Major North American/global carbapenem-resistant E. hormaechei epidemic clone.' },
      { code: 'ST66 / ST114', genes: ['blaVIM-1', 'blaCTX-M-15', 'blaOXA-48'], resistantTo: ['Meropenem', 'Ceftriaxone', 'Ciprofloxacin'], treatments: ['Cefiderocol', 'Ceftazidime-avibactam + Aztreonam'], notes: 'Circulating across European and Mediterranean hospitals.' },
      { code: 'ST108 / ST93', genes: ['blaNDM-1', 'blaOXA-48'], resistantTo: ['Meropenem', 'Piperacillin-tazobactam'], treatments: ['Ceftazidime-avibactam + Aztreonam', 'Cefiderocol'], notes: 'Emerging NDM-producing clones in Asia and North Africa.' }
    ]
  },
  {
    id: 'salmonella-typhi-fqr', pathogenClass: 'BACTERIA', name: 'Salmonella Typhi',
    phenotype: 'Fluoroquinolone-resistant',
    frameworks: { WHO_2024: 'HIGH', WHO_2017: 'HIGH' },
    aliases: ['typhoid', 'typhi', 'salmonella typhi', 'التيفوئيد'],
    riskSummary: 'WHO High (2017 & 2024) | >9M Cases/Yr',
    spreadMetric: 'Fecal-oral water/foodborne outbreaks in endemic zones',
    endemicRegions: 'South Asia (XDR epicenter), Sub-Saharan Africa & S.E. Asia.',
    searchQuery: '("Salmonella Typhi" OR "Salmonella enterica serovar Typhi") AND ("fluoroquinolone" OR "ciprofloxacin" OR "XDR" OR "typhoid")',
    transmission: 'Water/food contaminated by acute cases or chronic biliary carriers.',
    setting: 'LMIC WASH-deficient communities & returning travelers.',
    cfr: '1–4% treated; 10–20% untreated',
    riskFactors: 'Unsafe water, street food, poor sanitation, South Asia travel.',
    surveillanceMethods: 'Blood culture; pefloxacin screen; GenoTyphi SNP & WGS.',
    ipc: {
      isolation: 'Standard + Contact Precautions (incontinent) + Food-Handler Exclusion',
      measures: 'Soap-and-water hand hygiene; exclude food handlers until 3 negative stool cultures ≥48h post-therapy; deploy Typhoid Conjugate Vaccine (TCV) in outbreaks.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC HICPAC Isolation Precautions'
    },
    sts: [
      { code: 'H58 (4.3.1)', genes: ['gyrA', 'blaTEM-1'], resistantTo: ['Ciprofloxacin', 'Ampicillin', 'TMP-SMX'], treatments: ['Azithromycin', 'Ceftriaxone'], notes: 'Global MDR typhoid haplotype.' },
      { code: '4.3.1.1.P1 (XDR)', genes: ['blaCTX-M-15', 'qnrS1', 'gyrA'], resistantTo: ['Ceftriaxone', 'Ciprofloxacin', 'Ampicillin'], treatments: ['Azithromycin (oral)', 'Meropenem (severe)'], notes: 'XDR Pakistan clone spreading internationally.' },
      { code: '4.3.1.2', genes: ['gyrA', 'acrB'], resistantTo: ['Ciprofloxacin', 'Azithromycin (if acrB+)'], treatments: ['Ceftriaxone', 'Meropenem'], notes: 'Triple QRDR mutant; monitor acrB R717Q.' },
      { code: '4.3.1.3', genes: ['gyrA', 'blaTEM-1'], resistantTo: ['Ciprofloxacin', 'Ampicillin'], treatments: ['Azithromycin', 'Ceftriaxone'], notes: 'Regional H58 clade in Bangladesh/South Asia.' },
      { code: 'Genotype 3.3.2', genes: ['gyrA', 'qnrS1'], resistantTo: ['Ciprofloxacin', 'Nalidixic acid'], treatments: ['Azithromycin', 'Ceftriaxone'], notes: 'Non-H58 FQR lineage.' }
    ]
  },
  {
    id: 'shigella-fqr', pathogenClass: 'BACTERIA', name: 'Shigella spp.',
    phenotype: 'Fluoroquinolone-resistant',
    frameworks: { WHO_2024: 'HIGH', WHO_2017: 'MEDIUM' },
    aliases: ['shigella', 'dysentery', 'شيغيلا', 'الزحار'],
    riskSummary: 'WHO High (Upgraded 2024 from Medium 2017)',
    spreadMetric: 'Very high person-to-person infectivity (10–100 CFU)',
    endemicRegions: 'LMIC pediatric settings; Europe/N. America XDR travel & MSM clusters.',
    searchQuery: '("Shigella" OR "Shigella sonnei" OR "Shigella flexneri") AND ("fluoroquinolone" OR "ciprofloxacin" OR "azithromycin" OR "XDR")',
    transmission: 'Low-inoculum fecal-oral, daycares, food/water & sexual transmission.',
    setting: 'Pediatric dysentery & international XDR outbreaks.',
    cfr: '<1% adults; 5–15% malnourished children',
    riskFactors: 'Poor sanitation, crowded camps/daycares, unsafe water, travel.',
    surveillanceMethods: 'Stool culture / ipaH PCR; ciprofloxacin/azithromycin/ceftriaxone AST; cgMLST.',
    ipc: {
      isolation: 'Contact Precautions + Strict Soap-and-Water Handwashing',
      measures: 'Isolate symptomatic hospitalized/daycare cases; hypochlorite toilet sanitation; exclude food/childcare workers until negative clearance cultures.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC HICPAC Enteric Contact Precautions'
    },
    sts: [
      { code: 'S. sonnei Global III', genes: ['gyrA'], resistantTo: ['Ciprofloxacin', 'TMP-SMX'], treatments: ['Azithromycin', 'Ceftriaxone'], notes: 'Dominant global FQR S. sonnei lineage.' },
      { code: 'S. sonnei 3.6.1.1.2 (XDR)', genes: ['blaCTX-M-27', 'mph(A)', 'erm(B)', 'gyrA', 'qnrB19'], resistantTo: ['Ciprofloxacin', 'Azithromycin', 'Ceftriaxone'], treatments: ['Meropenem (severe)', 'Pivmecillinam'], notes: 'XDR international outbreak clone resistant to all WHO 1st/2nd-line agents.' },
      { code: 'S. sonnei Central Asia III', genes: ['gyrA', 'blaCTX-M-15'], resistantTo: ['Ciprofloxacin', 'Ceftriaxone'], treatments: ['Azithromycin', 'Meropenem'], notes: 'Expanding FQR/ESBL clade.' },
      { code: 'S. flexneri 2a (ST245)', genes: ['gyrA', 'mph(A)', 'blaOXA-1'], resistantTo: ['Ciprofloxacin', 'Ampicillin'], treatments: ['Ceftriaxone', 'Azithromycin'], notes: 'Endemic across North & Sub-Saharan Africa.' },
      { code: 'S. flexneri 3a (ST245)', genes: ['mph(A)', 'erm(B)', 'qnrS1'], resistantTo: ['Azithromycin', 'Ampicillin'], treatments: ['Ceftriaxone'], notes: 'Sexually transmissible MDR clone (pKSR100).' }
    ]
  },
  {
    id: 'efaecium-vre', pathogenClass: 'BACTERIA', name: 'Enterococcus faecium',
    phenotype: 'Vancomycin-resistant (VRE)',
    frameworks: { WHO_2024: 'HIGH', WHO_2017: 'HIGH', ESKAPE_2008: 'CRITICAL' },
    aliases: ['vre', 'enterococcus', 'faecium'],
    riskSummary: 'WHO High (2017 & 2024) | ESKAPE | BSL-2',
    spreadMetric: 'Prolonged hospital surface survival (weeks)',
    endemicRegions: 'Global ICUs, oncology & transplant hospitals.',
    searchQuery: '("Enterococcus faecium") AND ("vancomycin-resistant" OR "VRE" OR "vanA" OR "vanB")',
    transmission: 'Contaminated medical devices, surfaces & HCW hands.',
    setting: 'ICUs, hematology/oncology & transplant wards.',
    cfr: '20–35% in VRE bacteremia',
    riskFactors: 'Neutropenia, prior vancomycin/3GC use, GI colonization, central lines.',
    surveillanceMethods: 'Chromogenic VRE agar; vanA/vanB PCR; MLST (CC17) & cgMLST.',
    ipc: {
      isolation: 'Contact Precautions + Single Room / Cohorting',
      measures: 'Dedicated stethoscopes/cuffs; thorough bleach/EPA terminal room cleaning (VRE survives weeks on dry surfaces); active rectal screening during hematology/ICU clusters.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC HICPAC VRE / MDRO Precautions'
    },
    sts: [
      { code: 'ST17 (CC17)', genes: ['vanA'], resistantTo: ['Vancomycin', 'Ampicillin'], treatments: ['Linezolid', 'Daptomycin'], notes: 'Founder hospital-adapted CC17 VRE lineage.' },
      { code: 'ST80 (CC17)', genes: ['vanA', 'erm(B)'], resistantTo: ['Vancomycin', 'Ampicillin'], treatments: ['Linezolid', 'Daptomycin'], notes: 'Surging dominant VRE clone across Europe & Mediterranean.' },
      { code: 'ST117 (CC17)', genes: ['vanB', 'erm(B)'], resistantTo: ['Vancomycin', 'Ampicillin'], treatments: ['Linezolid', 'Daptomycin'], notes: 'Major European vanB Tn1549 clone.' },
      { code: 'ST203 (CC17)', genes: ['vanA', 'optrA'], resistantTo: ['Vancomycin', 'Linezolid (optrA+)'], treatments: ['Daptomycin'], notes: 'Epidemic clone with emerging linezolid resistance.' },
      { code: 'ST78 (CC17)', genes: ['vanA', 'cfr'], resistantTo: ['Vancomycin', 'Linezolid (cfr+)'], treatments: ['Daptomycin'], notes: 'Hospital outbreak clone with sporadic cfr.' }
    ]
  },
  {
    id: 'paeruginosa-crpa', pathogenClass: 'BACTERIA', name: 'Pseudomonas aeruginosa',
    phenotype: 'Carbapenem-resistant (CRPA)',
    frameworks: { WHO_2024: 'HIGH', WHO_2017: 'CRITICAL', ESKAPE_2008: 'CRITICAL' },
    aliases: ['crpa', 'pseudomonas', 'سيدوموناس'],
    riskSummary: 'WHO High (2024) | Was Critical (2017) | ESKAPE',
    spreadMetric: 'Hospital water-biofilm & ventilator reservoirs',
    endemicRegions: 'Global ICUs & burn units; MBL-CRPA common in Mediterranean, MENA, Asia & Latin America.',
    searchQuery: '("Pseudomonas aeruginosa") AND ("carbapenem-resistant" OR "CRPA" OR "DTR" OR "VIM" OR "ST235")',
    transmission: 'Hospital sinks, water biofilms, nebulizers & contact.',
    setting: 'ICUs, burn units, cystic fibrosis & neutropenic wards.',
    cfr: '25–40% in CRPA VAP/BSI',
    riskFactors: 'Ventilation, burns, CF, neutropenia, prior carbapenems.',
    surveillanceMethods: 'DTR AST; mCIM/eCIM + VIM/IMP/NDM PCR; MLST & WGS.',
    ipc: {
      isolation: 'Contact Precautions + Water/Sink Biofilm Engineering Controls',
      measures: 'Never dispose of patient fluids in handwashing sinks; point-of-use water filters in burn/ICU wards; sterile ventilator/nebulizer processing; cohorting for MBL-producing CRPA.',
      referenceKey: 'WHO_CRO', referenceLabel: 'WHO CRE/CRAB/CRPA Guidelines'
    },
    sts: [
      { code: 'ST235', genes: ['blaVIM-2', 'blaIMP-1', 'blaGES-5', 'oprD'], resistantTo: ['Meropenem', 'Imipenem', 'Ceftazidime'], treatments: ['Cefiderocol (MBL+)', 'Ceftolozane-tazobactam (MBL-)'], notes: 'Most widespread exoU+ hypervirulent high-risk CRPA clone.' },
      { code: 'ST111', genes: ['blaVIM-2', 'blaKPC-2', 'oprD'], resistantTo: ['Meropenem', 'Piperacillin-tazobactam'], treatments: ['Cefiderocol', 'Aztreonam (AST-proven)'], notes: 'Endemic Mediterranean/European VIM-2 clone.' },
      { code: 'ST175', genes: ['oprD'], resistantTo: ['Meropenem', 'Ceftazidime', 'Levofloxacin'], treatments: ['Ceftolozane-tazobactam', 'Ceftazidime-avibactam'], notes: 'European clone driven by chromosomal OprD/AmpC/MexXY.' },
      { code: 'ST244', genes: ['blaVIM-2', 'blaOXA-494', 'oprD'], resistantTo: ['Meropenem', 'Ciprofloxacin'], treatments: ['Ceftolozane-tazobactam', 'Cefiderocol'], notes: 'Global clinical & environmental clone.' },
      { code: 'ST357', genes: ['blaNDM-1', 'blaVIM-2', 'armA', 'oprD'], resistantTo: ['Meropenem', 'Ceftolozane-tazobactam', 'Amikacin'], treatments: ['Cefiderocol'], notes: 'Middle East/Asian exoU+ clone acquiring NDM-1.' }
    ]
  },
  {
    id: 'nts-fqr', pathogenClass: 'BACTERIA', name: 'Non-typhoidal Salmonella',
    phenotype: 'Fluoroquinolone-resistant',
    frameworks: { WHO_2024: 'HIGH', WHO_2017: 'HIGH' },
    aliases: ['salmonella', 'kentucky', 'infantis', 'سالمونيلا'],
    riskSummary: 'WHO High (2017 & 2024) | One-Health Zoonotic',
    spreadMetric: 'Global poultry/food chain + invasive iNTS in Africa',
    endemicRegions: 'Global food chain (ST198 North African origin); iNTS in Sub-Saharan Africa.',
    searchQuery: '("non-typhoidal Salmonella" OR "Salmonella Kentucky" OR "Salmonella Infantis" OR "Salmonella Typhimurium") AND ("fluoroquinolone" OR "ciprofloxacin" OR "ST198")',
    transmission: 'Zoonotic foodborne (poultry/eggs/meat); human-to-human in iNTS.',
    setting: 'Food chain & pediatric/HIV sepsis in Africa.',
    cfr: '<1% GI; 15–22% in African iNTS',
    riskFactors: 'Undercooked poultry, agricultural antibiotic use, HIV, malnutrition.',
    surveillanceMethods: 'One-Health sampling; Kauffmann-White serotyping; MLST & cgMLST.',
    ipc: {
      isolation: 'Standard + Contact Precautions (incontinent/pediatric) + Food-Safety IPC',
      measures: 'Exclude symptomatic food handlers; kitchen sanitation & thorough cooking; restrict veterinary fluoroquinolone use.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC HICPAC Isolation Precautions'
    },
    sts: [
      { code: 'S. Kentucky ST198', genes: ['gyrA', 'blaCTX-M-15'], resistantTo: ['Ciprofloxacin', 'Ampicillin', 'Gentamicin'], treatments: ['Ceftriaxone', 'Azithromycin', 'Meropenem (ESBL+)'], notes: 'North/East African-origin poultry clone widespread globally.' },
      { code: 'S. Infantis ST32 (pESI)', genes: ['blaCTX-M-65', 'gyrA'], resistantTo: ['Ciprofloxacin', 'Ceftriaxone'], treatments: ['Azithromycin', 'Meropenem'], notes: 'pESI megaplasmid broiler clone.' },
      { code: 'S. Typhimurium ST313', genes: ['blaTEM-1', 'qnrS1', 'blaCTX-M-15'], resistantTo: ['Ampicillin', 'TMP-SMX'], treatments: ['Ceftriaxone', 'Azithromycin'], notes: 'Invasive African iNTS bacteremia lineage.' },
      { code: 'S. Typhimurium ST34', genes: ['blaTEM-1', 'qnrS1', 'mcr-1'], resistantTo: ['Ampicillin', 'Tetracycline'], treatments: ['Ceftriaxone'], notes: 'Monophasic MDR swine/foodborne clone.' },
      { code: 'S. Enteritidis ST11', genes: ['gyrA', 'blaTEM-1', 'qnrS1'], resistantTo: ['Ciprofloxacin', 'Ampicillin'], treatments: ['Ceftriaxone', 'Azithromycin'], notes: 'Major global egg/poultry serovar.' }
    ]
  },
  {
    id: 'ngonorrhoeae-3gc-fqr', pathogenClass: 'BACTERIA', name: 'Neisseria gonorrhoeae',
    phenotype: '3GC and/or fluoroquinolone-resistant',
    frameworks: { WHO_2024: 'HIGH', WHO_2017: 'HIGH' },
    aliases: ['gonorrhea', 'gonorrhoeae', 'السيلان'],
    riskSummary: 'WHO High (2017 & 2024) | ~82M Cases/Yr',
    spreadMetric: 'Sexual transmission; silent pharyngeal penA reservoir',
    endemicRegions: 'Global; XDR FC428 detected in Asia, Europe, N. America & Australia.',
    searchQuery: '("Neisseria gonorrhoeae") AND ("ceftriaxone" OR "cephalosporin" OR "fluoroquinolone" OR "penA" OR "FC428")',
    transmission: 'Sexual contact & vertical neonatal ophthalmia.',
    setting: 'Community STI clinics worldwide.',
    cfr: 'Low mortality; high PID & infertility morbidity',
    riskFactors: 'Multiple partners, pharyngeal carriage, unprotected sex.',
    surveillanceMethods: 'WHO GASP / Euro-GASP; agar dilution MICs; NG-MAST/NG-STAR/MLST.',
    ipc: {
      isolation: 'Standard Precautions + STI Partner Notification & Test-of-Cure',
      measures: 'Mandatory test-of-cure (7–14 days) for resistant/pharyngeal cases; expedited partner therapy; neonatal ocular prophylaxis.',
      referenceKey: 'WHO_STI', referenceLabel: 'WHO STI Guidelines (2024)'
    },
    sts: [
      { code: 'ST1901 (FC428)', genes: ['penA', 'gyrA'], resistantTo: ['Ceftriaxone', 'Cefixime', 'Ciprofloxacin'], treatments: ['Ceftriaxone (high-dose)', 'Azithromycin + Gentamicin'], notes: 'Global mosaic penA-60.001 clone.' },
      { code: 'ST7363', genes: ['penA', 'gyrA', 'blaTEM-1'], resistantTo: ['Cefixime', 'Ciprofloxacin'], treatments: ['Ceftriaxone'], notes: 'Oral cephalosporin-resistant clade.' },
      { code: 'ST9363', genes: ['23S rRNA', 'gyrA'], resistantTo: ['Azithromycin', 'Ciprofloxacin'], treatments: ['Ceftriaxone'], notes: 'High-level azithromycin-resistant lineage.' },
      { code: 'ST1579', genes: ['penA', '23S rRNA', 'gyrA'], resistantTo: ['Ceftriaxone', 'Azithromycin'], treatments: ['Meropenem / Ertapenem'], notes: 'Emerging XDR lineage.' },
      { code: 'ST7827', genes: ['penA', 'gyrA'], resistantTo: ['Ceftriaxone (borderline)', 'Ciprofloxacin'], treatments: ['Ceftriaxone'], notes: 'European/Asian penA-13.001 clade.' }
    ]
  },
  {
    id: 'saureus-mrsa', pathogenClass: 'BACTERIA', name: 'Staphylococcus aureus',
    phenotype: 'Methicillin-resistant (MRSA)',
    frameworks: { WHO_2024: 'HIGH', WHO_2017: 'HIGH', ESKAPE_2008: 'CRITICAL' },
    aliases: ['mrsa', 'staphylococcus aureus', 'staph', 'المكورات العنقودية'],
    riskSummary: 'WHO High (2017 & 2024) | ESKAPE | >100k Deaths/Yr',
    spreadMetric: 'High hospital & community skin/nasal transmission',
    endemicRegions: 'Global; ST80 prominent in North Africa (Libya, Tunisia, Egypt) & Europe.',
    searchQuery: '("Staphylococcus aureus") AND ("MRSA" OR "methicillin-resistant" OR "mecA" OR "PVL")',
    transmission: 'Skin-to-skin contact, fomites, nasal carriage & HCW hands.',
    setting: 'HA-MRSA (BSI/VAP) & CA-MRSA (SSTIs).',
    cfr: '15–30% in MRSA bacteremia',
    riskFactors: 'Nasal colonization, IV catheters, dialysis, recent surgery, crowded housing.',
    surveillanceMethods: 'Cefoxitin screen; mecA/PVL PCR; SCCmec, spa-typing & MLST.',
    ipc: {
      isolation: 'Contact Precautions + ICU CHG Bathing & Pre-Op Decolonization',
      measures: 'Single room/cohorting; daily 2% CHG bathing in ICUs; nasal mupirocin + CHG pre-op for cardiac/orthopedic surgery; active surveillance during NICU/ICU clusters.',
      referenceKey: 'CDC_ISO', referenceLabel: 'SHEA/IDSA MRSA Compendium & CDC HICPAC'
    },
    sts: [
      { code: 'ST80 (CC80)', genes: ['mecA', 'lukS-PV', 'fusB'], resistantTo: ['Oxacillin', 'Fusidic acid', 'Tetracycline'], treatments: ['Vancomycin', 'Linezolid', 'TMP-SMX'], notes: 'Signature PVL+ North African/European CA-MRSA documented in Tripoli, Tunisia, Algeria & Egypt.' },
      { code: 'ST5 (CC5)', genes: ['mecA', 'erm(A)', 'tst'], resistantTo: ['Oxacillin', 'Erythromycin', 'Clindamycin'], treatments: ['Vancomycin', 'Daptomycin', 'Linezolid'], notes: 'Most frequent HA-MRSA complex in Tripoli Medical Centre surveillance & global hospitals.' },
      { code: 'ST8 (USA300)', genes: ['mecA', 'lukS-PV', 'tst'], resistantTo: ['Oxacillin', 'Cefazolin'], treatments: ['Vancomycin', 'Daptomycin', 'Linezolid'], notes: 'Hypervirulent CA-MRSA clone reported in Tripoli, Americas & Europe.' },
      { code: 'ST22 (EMRSA-15)', genes: ['mecA', 'erm(C)', 'gyrA', 'tst'], resistantTo: ['Oxacillin', 'Ciprofloxacin'], treatments: ['Vancomycin', 'Daptomycin'], notes: 'Dominant European, Gulf & Mediterranean HA-MRSA clone (also in Libya).' },
      { code: 'ST239 (CC8/CC30)', genes: ['mecA', 'erm(A)', 'gyrA'], resistantTo: ['Oxacillin', 'Ciprofloxacin', 'Gentamicin'], treatments: ['Vancomycin', 'Linezolid'], notes: 'Classic pan-MDR HA-MRSA across Egypt, Middle East & Asia.' },
      { code: 'ST30 (CC30)', genes: ['mecA', 'lukS-PV', 'fusB'], resistantTo: ['Oxacillin', 'Fusidic acid'], treatments: ['Vancomycin', 'TMP-SMX'], notes: 'Southwest Pacific PVL+ CA-MRSA.' }
    ]
  },
  // Historical WHO 2017 Entries (Removed in 2024) + C. difficile IPC Priority
  {
    id: 'hpylori-clar', pathogenClass: 'BACTERIA', name: 'Helicobacter pylori',
    phenotype: 'Clarithromycin-resistant (WHO BPPL 2017)',
    frameworks: { WHO_2017: 'HIGH' },
    aliases: ['pylori', 'helicobacter', 'جرثومة المعدة'],
    riskSummary: 'WHO High (2017 Historical; removed in 2024)',
    spreadMetric: 'Oral-oral / gastro-oral household transmission (~50% global carriage)',
    endemicRegions: 'High prevalence in Africa, MENA, Asia & Latin America.',
    searchQuery: '("Helicobacter pylori") AND ("clarithromycin" OR "23S rRNA" OR "resistance")',
    transmission: 'Oral-oral / fecal-oral within childhood households.',
    setting: 'Outpatient gastroenterology (peptic ulcer, gastritis, gastric MALT/carcinoma).',
    cfr: 'Chronic morbidity (gastric ulcer/cancer risk)',
    riskFactors: 'Childhood crowding, prior macrolide exposure, contaminated water.',
    surveillanceMethods: 'Stool antigen/UBT; gastric biopsy culture/PCR for 23S rRNA A2142G/A2143G.',
    ipc: {
      isolation: 'Standard Precautions + High-Level Endoscope Disinfection',
      measures: 'Strict high-level disinfection of gastroscopes/biopsy forceps; avoid empiric clarithromycin triple therapy where resistance >15%.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC HICPAC & ACG/Maastricht VI Guidelines'
    },
    sts: [
      { code: 'hpEurope / hpAfrica1', genes: ['23S rRNA'], resistantTo: ['Clarithromycin', 'Metronidazole'], treatments: ['Bismuth quadruple therapy (PPI + Bismuth + Tetracycline + Metronidazole)', 'Rifabutin triple'], notes: '23S rRNA A2143G drives triple-therapy eradication failure.' },
      { code: 'hpEastAsia (cagA+)', genes: ['23S rRNA', 'gyrA'], resistantTo: ['Clarithromycin', 'Levofloxacin'], treatments: ['Bismuth quadruple therapy', 'Vonoprazan dual therapy'], notes: 'Associated with high East Asian clarithromycin resistance.' }
    ]
  },
  {
    id: 'campylobacter-fqr', pathogenClass: 'BACTERIA', name: 'Campylobacter spp.',
    phenotype: 'Fluoroquinolone-resistant (WHO BPPL 2017)',
    frameworks: { WHO_2017: 'HIGH' },
    aliases: ['campylobacter', 'jejuni', 'كاميبلوباكتر'],
    riskSummary: 'WHO High (2017 Historical; removed in 2024)',
    spreadMetric: 'Leading global bacterial gastroenteritis via poultry',
    endemicRegions: 'Worldwide One-Health poultry food chain.',
    searchQuery: '("Campylobacter jejuni" OR "Campylobacter coli") AND ("fluoroquinolone" OR "ciprofloxacin" OR "gyrA" OR "cmeABC")',
    transmission: 'Undercooked poultry, raw milk & contaminated water.',
    setting: 'Community enteritis & post-infectious Guillain-Barré syndrome.',
    cfr: '<0.1% GI; severe in neonates/immunocompromised',
    riskFactors: 'Poultry handling, unpasteurized dairy, agricultural fluoroquinolones.',
    surveillanceMethods: 'Microaerophilic stool culture; gyrA T86I & RE-cmeABC PCR; MLST (ST21/ST45).',
    ipc: {
      isolation: 'Standard + Contact Precautions (incontinent) + Kitchen Hygiene',
      measures: 'Separate raw poultry prep surfaces; pasteurize milk; exclude symptomatic food handlers.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC HICPAC & WHO Foodborne Surveillance'
    },
    sts: [
      { code: 'ST21 / ST50 (C. jejuni)', genes: ['gyrA', 'cmeABC'], resistantTo: ['Ciprofloxacin', 'Tetracycline'], treatments: ['Supportive hydration (mild)', 'Azithromycin (severe/immunocompromised)'], notes: 'Global generalist poultry-human lineage.' },
      { code: 'ST828 (C. coli)', genes: ['gyrA', 'cmeABC', 'erm(B)'], resistantTo: ['Ciprofloxacin', 'Erythromycin'], treatments: ['Azithromycin (check MIC)', 'Meropenem (bacteremia)'], notes: 'Increasingly harbors erm(B) + RE-cmeABC conferring dual FQ/macrolide resistance.' }
    ]
  },
  {
    id: 'cdifficile-ipc', pathogenClass: 'BACTERIA', name: 'Clostridioides difficile',
    phenotype: 'Antibiotic-Associated / Hypervirulent (CDC Urgent & Core IPC)',
    frameworks: { WHO_2024: 'IPC_SPECIAL', WHO_2017: 'IPC_SPECIAL', ESKAPE_2008: 'IPC_SPECIAL' },
    aliases: ['c diff', 'cdiff', 'clostridioides', 'clostridium difficile'],
    riskSummary: 'CDC Urgent Threat | #1 HAI Diarrhea IPC Target',
    spreadMetric: 'Spores resist alcohol rub & survive months on hospital surfaces',
    endemicRegions: 'Global acute-care hospitals & long-term care facilities.',
    searchQuery: '("Clostridioides difficile" OR "Clostridium difficile") AND ("ribotype" OR "027" OR "fidaxomicin" OR "outbreak")',
    transmission: 'Fecal-oral ingestion of hardy environmental spores via hands & surfaces.',
    setting: 'Hospitalized elderly, post-antibiotic patients & long-term care.',
    cfr: '5–15% in severe/fulminant CDI (higher in RT027)',
    riskFactors: 'Clindamycin, fluoroquinolones, 3GCs, PPIs, age >65, prolonged stay.',
    surveillanceMethods: '2-step GDH + Toxin A/B EIA + NAAT; PCR ribotyping (RT027/RT078) & cgMLST.',
    ipc: {
      isolation: 'Contact Precautions + Soap & Water + Sporicidal Bleach Disinfection',
      measures: 'CRITICAL IPC RULE: Alcohol hand rub does NOT kill C. difficile spores — wash hands with SOAP AND WATER; daily & terminal sporicidal (5,000 ppm hypochlorite) cleaning; continue isolation ≥48h after diarrhea resolves.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC HICPAC & SHEA/IDSA CDI Compendium'
    },
    sts: [
      { code: 'Ribotype 027 (ST1 / NAP1)', genes: ['tcdA', 'gyrA'], resistantTo: ['Moxifloxacin', 'Clindamycin', 'Erythromycin'], treatments: ['Fidaxomicin (preferred)', 'Vancomycin (oral)', 'Bezlotoxumab / FMT (recurrent)'], notes: 'Hypervirulent binary-toxin+ epidemic clone causing severe ICU outbreaks.' },
      { code: 'Ribotype 078 (ST11)', genes: ['tcdA'], resistantTo: ['Tetracycline', 'Fluoroquinolones'], treatments: ['Fidaxomicin', 'Vancomycin (oral)'], notes: 'One-Health zoonotic ribotype linked to community-onset severe CDI.' },
      { code: 'Ribotype 014/020 (ST2)', genes: ['tcdA'], resistantTo: ['Clindamycin (variable)'], treatments: ['Fidaxomicin', 'Vancomycin (oral)'], notes: 'Most prevalent endemic hospital ribotype in Europe and Australia.' }
    ]
  },
  // Medium Priority 2024 Bacteria
  {
    id: 'gas-macrolide', pathogenClass: 'BACTERIA', name: 'Group A Streptococci',
    phenotype: 'Macrolide-resistant (S. pyogenes)',
    frameworks: { WHO_2024: 'MEDIUM' },
    aliases: ['gas', 'strep pyogenes', 'scarlet fever'],
    riskSummary: 'WHO Medium (Added 2024) | 100% Penicillin-Susceptible',
    spreadMetric: 'Droplet & skin-contact school/household surges',
    endemicRegions: 'Global; >50–90% macrolide-R in East Asia; M1UK surges in Europe.',
    searchQuery: '("Group A Streptococcus" OR "Streptococcus pyogenes") AND ("macrolide" OR "erythromycin" OR "clindamycin" OR "erm")',
    transmission: 'Respiratory droplets & draining skin lesions.',
    setting: 'Pharyngitis, scarlet fever & invasive GAS (iGAS).',
    cfr: '10–20% in iGAS (30–50% in STSS)',
    riskFactors: 'School crowding, varicella, postpartum state, IV drug use.',
    surveillanceMethods: 'D-test; emm-typing & MLST; iGAS notifiable surveillance.',
    ipc: {
      isolation: 'Droplet + Contact Precautions (until ≥24h of effective penicillin therapy)',
      measures: 'Contain wound drainage; 24h post-antibiotic droplet isolation; targeted chemoprophylaxis for high-risk contacts in iGAS clusters.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC HICPAC Isolation Precautions'
    },
    sts: [
      { code: 'emm1 (ST28 / M1UK)', genes: ['erm(B)', 'hvgA'], resistantTo: ['Erythromycin', 'Azithromycin'], treatments: ['Penicillin / Amoxicillin (100% active)', 'Clindamycin (anti-toxin if D-test neg)'], notes: 'Hyper-toxigenic M1UK sublineage.' },
      { code: 'emm12 (ST36)', genes: ['erm(B)', 'mef(A)'], resistantTo: ['Erythromycin', 'Azithromycin'], treatments: ['Penicillin', 'Linezolid (severe iGAS)'], notes: 'High macrolide-R East Asian scarlet fever clone.' },
      { code: 'emm28 (ST52)', genes: ['erm(A)', 'erm(B)'], resistantTo: ['Erythromycin', 'Clindamycin'], treatments: ['Penicillin', 'Vancomycin (severe allergy)'], notes: 'Linked to postpartum sepsis.' },
      { code: 'emm89 (ST101)', genes: ['erm(B)', 'mef(A)'], resistantTo: ['Erythromycin'], treatments: ['Penicillin'], notes: 'Acapsular invasive clade.' }
    ]
  },
  {
    id: 'spneumoniae-macrolide', pathogenClass: 'BACTERIA', name: 'Streptococcus pneumoniae',
    phenotype: 'Macrolide-resistant',
    frameworks: { WHO_2024: 'MEDIUM', WHO_2017: 'MEDIUM' },
    aliases: ['pneumococcus', 'pneumoniae', 'المكورات الرئوية'],
    riskSummary: 'WHO Medium (2017 & 2024) | Leading Pediatric Pneumonia Killer',
    spreadMetric: 'Respiratory droplets from pediatric nasopharyngeal carriage',
    endemicRegions: 'Global; curbed by PCV13/15/20 vaccination.',
    searchQuery: '("Streptococcus pneumoniae") AND ("macrolide" OR "erythromycin" OR "azithromycin" OR "erm(B)" OR "ST320")',
    transmission: 'Respiratory droplets from colonized children.',
    setting: 'CAP, otitis media, bacteremia & meningitis.',
    cfr: '10–25% in adult IPD & meningitis',
    riskFactors: 'Age <2 or >65, unvaccinated (no PCV), daycare, asplenia, COPD.',
    surveillanceMethods: 'Quellung/PCR serotyping; oxacillin/erythromycin AST; MLST.',
    ipc: {
      isolation: 'Standard Precautions (+ Droplet in MDR clusters) + Conjugate Vaccination',
      measures: 'PCV13/15/20 immunization disrupts ST320 carriage; droplet isolation during institutional MDR outbreaks.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC HICPAC & WHO PCV Position Paper'
    },
    sts: [
      { code: 'ST320 (19A)', genes: ['erm(B)', 'mef(E)', 'pbp'], resistantTo: ['Azithromycin', 'Penicillin (high MIC)', 'TMP-SMX'], treatments: ['High-dose Amoxicillin', 'Ceftriaxone + Vancomycin (meningitis)'], notes: 'Dual erm(B)+mef(E) MDR serotype 19A clone.' },
      { code: 'ST156 (Spain9V-3)', genes: ['pbp', 'mef(A)'], resistantTo: ['Erythromycin', 'TMP-SMX'], treatments: ['Ceftriaxone'], notes: 'International capsular-switching PMEN clone.' },
      { code: 'ST81 (Spain23F-1)', genes: ['erm(B)', 'pbp'], resistantTo: ['Azithromycin', 'Penicillin'], treatments: ['Ceftriaxone'], notes: 'Classic Tn916 MDR clone.' },
      { code: 'ST63 (15A)', genes: ['erm(B)', 'pbp'], resistantTo: ['Azithromycin', 'Clindamycin'], treatments: ['High-dose Amoxicillin', 'Ceftriaxone'], notes: 'Post-PCV13 replacement MDR lineage.' }
    ]
  },
  {
    id: 'hinfluenzae-amp', pathogenClass: 'BACTERIA', name: 'Haemophilus influenzae',
    phenotype: 'Ampicillin-resistant',
    frameworks: { WHO_2024: 'MEDIUM', WHO_2017: 'MEDIUM' },
    aliases: ['haemophilus', 'hib', 'blnar'],
    riskSummary: 'WHO Medium (2017 & 2024)',
    spreadMetric: 'Respiratory droplet & nasopharyngeal carriage',
    endemicRegions: 'Global; BLNAR high in Japan/Europe; Hib in under-vaccinated regions.',
    searchQuery: '("Haemophilus influenzae") AND ("ampicillin-resistant" OR "BLNAR" OR "ftsI" OR "TEM-1")',
    transmission: 'Respiratory droplets & pharyngeal secretions.',
    setting: 'COPD exacerbations, otitis media & Hib/NTHi invasive disease.',
    cfr: '5–15% in invasive NTHi / Hib meningitis',
    riskFactors: 'COPD, lack of Hib vaccine, elderly care homes.',
    surveillanceMethods: 'Nitrocefin BL test; bexA PCR; ftsI sequencing & MLST.',
    ipc: {
      isolation: 'Droplet Precautions for 24h Post-Effective Therapy (Invasive Hib)',
      measures: 'Universal infant Hib vaccination; rifampicin chemoprophylaxis for unvaccinated household/daycare contacts of invasive Hib.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC HICPAC Isolation Precautions'
    },
    sts: [
      { code: 'ST107 (NTHi)', genes: ['blaTEM-1', 'ftsI'], resistantTo: ['Ampicillin', 'Amoxicillin'], treatments: ['Amoxicillin-clavulanate (TEM-1 only)', 'Ceftriaxone'], notes: 'Leading NTHi respiratory lineage.' },
      { code: 'ST142 (BLNAR)', genes: ['ftsI'], resistantTo: ['Ampicillin', 'Amoxicillin-clavulanate'], treatments: ['Ceftriaxone'], notes: 'PBP3 N526K; clavulanate is ineffective.' },
      { code: 'ST57 (BLNAR)', genes: ['ftsI'], resistantTo: ['Ampicillin', 'Amoxicillin-clavulanate'], treatments: ['Ceftriaxone'], notes: 'Prevalent BLNAR clone in Asia & Europe.' },
      { code: 'ST6 (Hib)', genes: ['blaTEM-1'], resistantTo: ['Ampicillin', 'Chloramphenicol'], treatments: ['Ceftriaxone', 'Rifampicin prophylaxis'], notes: 'Invasive meningitis in unvaccinated infants.' }
    ]
  },
  {
    id: 'gbs-penicillin', pathogenClass: 'BACTERIA', name: 'Group B Streptococci',
    phenotype: 'Penicillin-resistant (reduced susceptibility — S. agalactiae)',
    frameworks: { WHO_2024: 'MEDIUM' },
    aliases: ['gbs', 'agalactiae', 'group b strep'],
    riskSummary: 'WHO Medium (Added 2024) | >90,000 Infant Deaths/Yr',
    spreadMetric: 'Vertical maternal-neonatal delivery & NICU transmission',
    endemicRegions: 'Global; PRGBS (PBP2X) reported in Japan, N. America & Europe.',
    searchQuery: '("Group B Streptococcus" OR "Streptococcus agalactiae") AND ("penicillin" OR "PBP2X" OR "PRGBS")',
    transmission: 'Vertical intrapartum delivery & mucosal contact.',
    setting: 'Neonatal sepsis/meningitis & elderly bacteremia.',
    cfr: '5–10% neonatal sepsis (higher in preterm)',
    riskFactors: 'Maternal colonization, ROM >18h, preterm birth, diabetes.',
    surveillanceMethods: '35–37 wk antenatal screening; penicillin/ceftibuten MICs; cps & MLST.',
    ipc: {
      isolation: 'Standard Precautions + Maternal Screening & Intrapartum Prophylaxis (IAP)',
      measures: 'Universal 35–37 wk screening + timely IV IAP; strict NICU hand hygiene & aseptic line/breast-pump handling to stop late-onset clusters.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC / ACOG GBS & WHO Neonatal IPC'
    },
    sts: [
      { code: 'ST17 (CC17, Serotype III)', genes: ['hvgA', 'pbp', 'erm(B)'], resistantTo: ['Tetracycline', 'Erythromycin'], treatments: ['Penicillin G', 'Ceftriaxone'], notes: 'Hypervirulent neonatal meningitis clone.' },
      { code: 'ST1 (CC1, Serotype V)', genes: ['pbp', 'erm(B)', 'mef(A)'], resistantTo: ['Penicillin (PRGBS)', 'Erythromycin', 'Clindamycin'], treatments: ['Ceftriaxone', 'Vancomycin (PRGBS)'], notes: 'Principal MDR PRGBS lineage.' },
      { code: 'ST19 / ST23', genes: ['pbp', 'erm(B)'], resistantTo: ['Erythromycin', 'Clindamycin'], treatments: ['Penicillin G', 'Vancomycin (allergy+R)'], notes: 'Common maternal colonizers.' }
    ]
  },

  // ==================== FUNGI (WHO FPPL 2022) ====================
  {
    id: 'cauris-fppl', pathogenClass: 'FUNGI', name: 'Candida auris',
    phenotype: 'Multidrug / Pan-resistant Yeast (WHO FPPL Critical)',
    frameworks: {},
    aliases: ['candida auris', 'auris', 'كانديدا اوريس'],
    riskSummary: 'WHO FPPL Critical (2022) | CDC Urgent Threat',
    spreadMetric: 'Explosive ICU skin-colonization & environmental outbreaks',
    endemicRegions: 'Global ICUs across South Asia, Africa, Middle East, Europe & Americas.',
    searchQuery: '("Candida auris") AND ("resistance" OR "clade" OR "echinocandin" OR "ERG11" OR "FKS1" OR "outbreak")',
    transmission: 'Prolonged human skin colonization, shared axillary thermometers/equipment & hospital surfaces.',
    setting: 'ICUs, long-term acute care & immunocompromised wards.',
    cfr: '30–60% crude mortality in candidemia',
    riskFactors: 'Prolonged ICU stay, central venous lines, broad-spectrum antibiotics, antifungals, mechanical ventilation.',
    surveillanceMethods: 'MALDI-TOF / ITS sequencing (often misidentified by biochemical kits!); antifungal BMD; Clade WGS.',
    ipc: {
      isolation: 'Contact Precautions + Single Room + Sporicidal Disinfection',
      measures: 'CRITICAL IPC: Quaternary ammonium disinfectants FAIL against C. auris — use EPA-listed sporicidal / 1,000–5,000 ppm chlorine or H2O2; screen axillary/groin swabs of contacts; patients remain colonized for months.',
      referenceKey: 'WHO_FPPL', referenceLabel: 'WHO FPPL (2022) & CDC Candida auris IPC'
    },
    sts: [
      { code: 'Clade I (South Asian)', genes: ['ERG11', 'FKS1'], resistantTo: ['Fluconazole (>90%)', 'Amphotericin B (~30%)', 'Echinocandins (if FKS1+)'], treatments: ['Caspofungin (or Micafungin/Anidulafungin)', 'Liposomal Amphotericin B (if FKS1+)'], notes: 'Frequently MDR and associated with major hospital outbreaks globally.' },
      { code: 'Clade III (African)', genes: ['ERG11', 'CDR1'], resistantTo: ['Fluconazole', 'Voriconazole'], treatments: ['Caspofungin / Micafungin'], notes: 'Common in Africa and European/UK hospital introductions.' },
      { code: 'Clade IV (South American)', genes: ['ERG11', 'FKS1'], resistantTo: ['Fluconazole', 'Echinocandins (emerging)'], treatments: ['Caspofungin', 'Liposomal Amphotericin B'], notes: 'High outbreak potential in Latin America and US hospitals.' },
      { code: 'Clade II / Clade V (East Asian / Iranian)', genes: ['ERG11'], resistantTo: ['Fluconazole (variable)'], treatments: ['Caspofungin'], notes: 'Clade II often linked to otomycosis; Clade V identified in Iran.' }
    ]
  },
  {
    id: 'afumigatus-fppl', pathogenClass: 'FUNGI', name: 'Aspergillus fumigatus',
    phenotype: 'Azole-resistant Invasive Mold (WHO FPPL Critical)',
    frameworks: {},
    aliases: ['aspergillus', 'fumigatus', 'اسبرجلس'],
    riskSummary: 'WHO FPPL Critical (2022)',
    spreadMetric: 'Airborne conidia inhalation; agricultural azole selection',
    endemicRegions: 'Global; environmental TR34/L98H prominent in Europe, Asia & Middle East.',
    searchQuery: '("Aspergillus fumigatus") AND ("azole-resistant" OR "cyp51A" OR "TR34" OR "voriconazole")',
    transmission: 'Inhalation of airborne conidia from soil, compost & hospital construction dust.',
    setting: 'Hematology/AML, HSCT, solid-organ transplant & severe viral pneumonia (CAPA/IAPA).',
    cfr: '40–85% in azole-resistant invasive aspergillosis',
    riskFactors: 'Prolonged neutropenia, corticosteroids, HSCT, hospital renovation dust, prior azoles.',
    surveillanceMethods: 'Galactomannan / BAL culture; azole screening agar; cyp51A PCR/sequencing.',
    ipc: {
      isolation: 'Protective Environment (HEPA Filtration ≥12 ACH) + Construction Dust Control',
      measures: 'Positive-pressure HEPA rooms for severely neutropenic/HSCT patients; strict ICRA barriers during hospital construction/renovation; avoid potted plants/dried flowers in oncology wards.',
      referenceKey: 'WHO_FPPL', referenceLabel: 'WHO FPPL (2022) & CDC Construction ICRA'
    },
    sts: [
      { code: 'TR34 / L98H Lineage', genes: ['cyp51A'], resistantTo: ['Voriconazole', 'Itraconazole', 'Posaconazole'], treatments: ['Liposomal Amphotericin B', 'Voriconazole + Echinocandin (if MIC borderline)'], notes: 'Environmental pan-azole-resistant haplotype driven by agricultural DMI fungicides.' },
      { code: 'TR46 / Y121F / T289A', genes: ['cyp51A'], resistantTo: ['Voriconazole (high-level)', 'Isavuconazole'], treatments: ['Liposomal Amphotericin B'], notes: 'Confers extreme voriconazole MICs even in azole-naive patients.' }
    ]
  },
  {
    id: 'cneoformans-fppl', pathogenClass: 'FUNGI', name: 'Cryptococcus neoformans',
    phenotype: 'Invasive Encapsulated Yeast (WHO FPPL Critical)',
    frameworks: {},
    aliases: ['cryptococcus', 'neoformans'],
    riskSummary: 'WHO FPPL Critical (2022) | Major HIV Meningitis Killer',
    spreadMetric: 'Environmental inhalation (avian droppings/soil); non-contagious',
    endemicRegions: 'Global; highest mortality in Sub-Saharan Africa & advanced HIV populations.',
    searchQuery: '("Cryptococcus neoformans") AND ("meningitis" OR "fluconazole" OR "amphotericin" OR "VNI")',
    transmission: 'Inhalation of environmental basidiospores/yeasts (NOT person-to-person).',
    setting: 'Advanced HIV/AIDS (CD4 <100), transplant & immunosuppressed patients.',
    cfr: '20–50% in cryptococcal meningitis',
    riskFactors: 'Advanced HIV, corticosteroids, organ transplantation.',
    surveillanceMethods: 'CrAg lateral-flow antigen assay; CSF India ink/culture; MLST (VNI/VNII).',
    ipc: {
      isolation: 'Standard Precautions (Not Person-to-Person Transmissible)',
      measures: 'No isolation needed; focus on early CrAg screening in HIV CD4 <100 and aseptic lumbar puncture infection control.',
      referenceKey: 'WHO_FPPL', referenceLabel: 'WHO FPPL (2022) & WHO Cryptococcal Guidelines'
    },
    sts: [
      { code: 'VNI (var. grubii)', genes: ['ERG11'], resistantTo: ['Echinocandins (intrinsic)', 'Fluconazole (heteroresistance)'], treatments: ['Liposomal Amphotericin B + Flucytosine (induction)', 'Fluconazole (consolidation)'], notes: 'Globally dominant molecular type causing >90% of HIV-associated cryptococcal meningitis.' },
      { code: 'VNII / VNB', genes: ['ERG11'], resistantTo: ['Echinocandins (intrinsic)'], treatments: ['Liposomal Amphotericin B + Flucytosine'], notes: 'Genetically diverse lineages with notable Southern African VNB burden.' }
    ]
  },
  {
    id: 'calbicans-fppl', pathogenClass: 'FUNGI', name: 'Candida albicans',
    phenotype: 'Azole / Echinocandin-resistant (WHO FPPL Critical)',
    frameworks: {},
    aliases: ['candida albicans', 'candidiasis', 'كانديدا'],
    riskSummary: 'WHO FPPL Critical (2022)',
    spreadMetric: 'Endogenous mucosal translocation & catheter-related BSI',
    endemicRegions: 'Global hospitals & outpatient mucosal disease.',
    searchQuery: '("Candida albicans") AND ("fluconazole" OR "echinocandin" OR "ERG11" OR "FKS1" OR "candidemia")',
    transmission: 'Endogenous GI/mucosal colonization; catheter hub contamination in ICUs.',
    setting: 'ICU candidemia, TPN, abdominal surgery & HIV oropharyngeal disease.',
    cfr: '25–40% in ICU candidemia',
    riskFactors: 'Central lines, TPN, broad-spectrum antibiotics, abdominal perforation, neutropenia.',
    surveillanceMethods: 'Blood culture; chromogenic agar; antifungal MICs; ERG11/FKS1 sequencing.',
    ipc: {
      isolation: 'Standard Precautions + CLABSI Central-Line Care Bundles',
      measures: 'Strict aseptic central-line insertion & hub disinfection; prompt catheter removal in candidemia; antifungal stewardship.',
      referenceKey: 'WHO_FPPL', referenceLabel: 'WHO FPPL (2022) & CDC CLABSI Bundle'
    },
    sts: [
      { code: 'Clade 1 (Azole-R)', genes: ['ERG11', 'CDR1'], resistantTo: ['Fluconazole', 'Voriconazole'], treatments: ['Caspofungin / Micafungin', 'Liposomal Amphotericin B'], notes: 'Most prevalent global clade with acquired CDR1/MDR1 azole efflux.' },
      { code: 'FKS1-Mutant Clades', genes: ['FKS1'], resistantTo: ['Caspofungin', 'Micafungin'], treatments: ['Liposomal Amphotericin B', 'Fluconazole (if azole-S)'], notes: 'Emerging post-echinocandin exposure in ICU patients.' }
    ]
  },

  // ==================== VIRUSES (EPIDEMIC & IPC) ====================
  {
    id: 'ebola-vhf', pathogenClass: 'VIRUSES', name: 'Ebola virus',
    phenotype: 'Filovirus Hemorrhagic Fever (BSL-4 High-Consequence)',
    frameworks: {},
    aliases: ['ebola', 'filovirus', 'vhf', 'ايبولا', 'إيبولا'],
    riskSummary: 'WHO High-Consequence Priority | BSL-4 | Extreme Fatality',
    spreadMetric: 'R0 ~1.5–2.5 (explosive via body fluids & unsafe burials)',
    endemicRegions: 'Central & West Africa (DRC, Uganda, Guinea, Sierra Leone, Liberia).',
    searchQuery: '("Ebola virus" OR "Ebolavirus") AND ("outbreak" OR "surveillance" OR "IPC" OR "vaccine" OR "Africa")',
    transmission: 'Direct contact with blood, secretions, organs, or contaminated surfaces/needles of infected humans/animals.',
    setting: 'Rural spillover -> healthcare amplification & funeral transmission.',
    cfr: '25–90% (avg ~50% across outbreaks)',
    riskFactors: 'Caregiving without VHF PPE, unsafe traditional burials, bushmeat exposure, healthcare sharps.',
    surveillanceMethods: 'RT-PCR (NP/VP35/GP genes) in BSL-3/4 mobile labs; rapid antigen RDT; viral WGS contact tracing.',
    ipc: {
      isolation: 'BSL-4 / VHF Contact + Airborne/Droplet Precautions (Negative Pressure AIIR)',
      measures: 'Full impermeable VHF PPE (coverall, double gloves, N95, face shield/hood, boots) with trained buddy/doffing observer; dedicated waste incineration; 5,000 ppm chlorine; dignified safe burials; rVSV-ZEBOV ring vaccination.',
      referenceKey: 'WHO_VHF', referenceLabel: 'WHO Ebola IPC & CDC VHF Appendix A (2024)'
    },
    sts: [
      { code: 'Zaire ebolavirus (Makona / Ituri)', genes: ['GP / VP35'], resistantTo: ['No approved small-molecule antiviral (supportive + mAbs)'], treatments: ['Inmazeb / Ebanga (monoclonal antibodies)', 'Aggressive IV fluid/electrolyte ICU support', 'rVSV-ZEBOV vaccine'], notes: 'Most lethal & frequent outbreak species (West Africa 2014–16, DRC).' },
      { code: 'Sudan ebolavirus', genes: ['GP / VP35'], resistantTo: ['Zaire-specific mAbs & rVSV-ZEBOV do NOT cross-protect'], treatments: ['Intensive supportive care', 'Candidate Sudan vaccines/mAbs in trials'], notes: 'Caused major 2022–2023 Uganda outbreaks; requires species-specific diagnostics.' }
    ]
  },
  {
    id: 'sars-cov-2', pathogenClass: 'VIRUSES', name: 'SARS-CoV-2',
    phenotype: 'Pandemic Betacoronavirus (COVID-19)',
    frameworks: {},
    aliases: ['corona', 'coronavirus', 'covid', 'covid-19', 'sars-cov-2', 'كورونا', 'كوفيد'],
    riskSummary: 'WHO Pandemic Respiratory Priority | BSL-3',
    spreadMetric: 'High airborne transmissibility (Omicron R0 ~8–12)',
    endemicRegions: 'Global continuous circulation with seasonal/variant waves.',
    searchQuery: '("SARS-CoV-2" OR "COVID-19") AND ("variant" OR "IPC" OR "transmission" OR "surveillance" OR "hospital")',
    transmission: 'Aerosols & respiratory droplets, amplified in poorly ventilated indoor spaces.',
    setting: 'Community, hospitals, elderly care facilities & immunocompromised wards.',
    cfr: '<0.5% in vaccinated general pop; higher in elderly/unvaccinated',
    riskFactors: 'Age >65, immunosuppression, obesity, chronic cardiopulmonary disease, poor ventilation.',
    surveillanceMethods: 'RT-PCR / RAT; wastewater surveillance; Spike WGS (GISAID/Nextstrain).',
    ipc: {
      isolation: 'Airborne + Contact Precautions (N95/FFP2 + Eye Protection + Ventilation)',
      measures: 'N95/FFP2 respirator + goggles/face shield; ≥6–12 ACH ventilation/HEPA filtration; patient source-control masking; 5–10 day isolation depending on immunocompromised status.',
      referenceKey: 'CDC_ISO', referenceLabel: 'WHO & CDC COVID-19 IPC Guidance'
    },
    sts: [
      { code: 'Omicron JN.1 / KP.2 / XEC', genes: ['Spike RBD'], resistantTo: ['Older monoclonal antibodies (bamlanivimab/casirivimab)'], treatments: ['Nirmatrelvir-ritonavir (Paxlovid)', 'Remdesivir', 'Dexamethasone (hypoxic)', 'Updated mRNA/protein vaccines'], notes: 'Current immune-evasive lineages with preserved Mpro protease inhibitor sensitivity.' },
      { code: 'Omicron XBB / BA.5 (Historical)', genes: ['Spike RBD'], resistantTo: ['Early anti-Spike mAbs'], treatments: ['Nirmatrelvir-ritonavir', 'Remdesivir'], notes: 'Predecessor Omicron lineages displaced by JN.1/KP clades.' }
    ]
  },
  {
    id: 'mers-cov', pathogenClass: 'VIRUSES', name: 'MERS-CoV',
    phenotype: 'Middle East Respiratory Syndrome Coronavirus (BSL-3)',
    frameworks: {},
    aliases: ['mers', 'camel', 'ميرس', 'متلازمة الشرق الاوسط'],
    riskSummary: 'WHO High-Priority Epidemic Pathogen | CFR ~35%',
    spreadMetric: 'Low community R0 (<1) but explosive nosocomial ICU outbreaks',
    endemicRegions: 'Arabian Peninsula (Saudi Arabia, UAE, Oman, Jordan) & dromedary camel belts (incl. North/East Africa).',
    searchQuery: '("MERS-CoV" OR "Middle East respiratory syndrome") AND ("surveillance" OR "camel" OR "hospital" OR "outbreak")',
    transmission: 'Dromedary camel spillover + nosocomial respiratory droplet/aerosol clusters.',
    setting: 'Hospital ERs, dialysis units & ICUs.',
    cfr: '~35% overall case fatality rate',
    riskFactors: 'Direct dromedary camel contact, healthcare exposure without N95, diabetes, CKD.',
    surveillanceMethods: 'upE / ORF1a RT-PCR; dromedary serology; Spike Clade A/B/C sequencing.',
    ipc: {
      isolation: 'Airborne + Contact + Eye Protection (AIIR Negative Pressure)',
      measures: 'Immediate triage screening for travel/camel exposure; N95 + face shield + gown/gloves; aerosol-generating procedure restrictions.',
      referenceKey: 'CDC_ISO', referenceLabel: 'WHO MERS-CoV IPC & CDC Appendix A'
    },
    sts: [
      { code: 'Clade B (Arabian Peninsula)', genes: ['Spike RBD'], resistantTo: ['No licensed specific antiviral'], treatments: ['Intensive organ/respiratory ICU support', 'Avoid unpasteurized camel milk'], notes: 'Drives human cases and hospital super-spreader clusters.' },
      { code: 'Clade C (African Camel Lineages)', genes: ['Spike RBD'], resistantTo: ['No licensed specific antiviral'], treatments: ['Supportive care & One-Health camel surveillance'], notes: 'Widely circulates in North/East African dromedaries with distinct Spike/ORF4b traits.' }
    ]
  },
  {
    id: 'influenza-ab', pathogenClass: 'VIRUSES', name: 'Influenza A / B (incl. H5N1)',
    phenotype: 'Seasonal & Avian Spillover Orthomyxovirus',
    frameworks: {},
    aliases: ['flu', 'influenza', 'h1n1', 'h5n1', 'انفلونزا', 'انفلونزا الطيور'],
    riskSummary: 'WHO Global Pandemic Preparedness Priority (H5N1 High Alert)',
    spreadMetric: 'Seasonal R0 ~1.3–1.8; rapid ward & school spread',
    endemicRegions: 'Global seasonal epidemics; H5N1 Clade 2.3.4.4b global wildlife/poultry/cattle.',
    searchQuery: '("Influenza" OR "H1N1" OR "H5N1") AND ("oseltamivir" OR "H275Y" OR "surveillance" OR "outbreak")',
    transmission: 'Respiratory droplets, aerosols & contaminated fomites; avian spillover for H5N1.',
    setting: 'Community winters, nursing homes, pediatric wards & ICUs.',
    cfr: '<0.1% seasonal; ~50% historical human H5N1',
    riskFactors: 'Pregnancy, age <5/>65, asthma/COPD, poultry/dairy exposure (H5N1).',
    surveillanceMethods: 'WHO GISRS RT-PCR subtyping; NA H275Y neuraminidase assay; HA WGS.',
    ipc: {
      isolation: 'Droplet Precautions (Seasonal) / Airborne + Contact + Eye (Novel Avian H5N1)',
      measures: 'Annual HCW & patient vaccination; surgical mask + single room for seasonal flu (7 days or 24h afebrile); N95 + goggles for suspected H5N1; post-exposure oseltamivir in ward outbreaks.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC Influenza IPC & WHO GISRS'
    },
    sts: [
      { code: 'A(H1N1)pdm09 / A(H3N2)', genes: ['HA / NA'], resistantTo: ['Adamantanes (amantadine >99%)', 'Oseltamivir (if H275Y+)'], treatments: ['Oseltamivir (within 48h)', 'Baloxavir marboxil (active vs H275Y)', 'Annual influenza vaccine'], notes: 'Dominant seasonal human strains.' },
      { code: 'H5N1 Clade 2.3.4.4b', genes: ['HA / NA'], resistantTo: ['Adamantanes'], treatments: ['Oseltamivir (early empiric)', 'Baloxavir', 'Pre-pandemic H5 vaccines'], notes: 'High-priority panzootic clade monitored for PB2 E627K mammalian adaptation.' }
    ]
  },
  {
    id: 'rsv-virus', pathogenClass: 'VIRUSES', name: 'Respiratory Syncytial Virus (RSV)',
    phenotype: 'Pediatric & Elderly Pneumovirus (NICU Outbreak Risk)',
    frameworks: {},
    aliases: ['rsv', 'bronchiolitis'],
    riskSummary: 'Leading Global Infant Hospitalization & NICU Virus',
    spreadMetric: 'R0 ~3.0; intense NICU & pediatric ward fomite/droplet spread',
    endemicRegions: 'Global seasonal winter epidemics.',
    searchQuery: '("Respiratory syncytial virus" OR "RSV") AND ("NICU" OR "outbreak" OR "nirsevimab" OR "surveillance")',
    transmission: 'Large respiratory droplets & prolonged fomite survival on cribs/hands.',
    setting: 'NICUs, pediatric wards & geriatric long-term care.',
    cfr: 'Low in HICs; ~100,000 global under-5 deaths/yr (97% in LMICs)',
    riskFactors: 'Prematurity, BPD, congenital heart disease, age <6 months, frail elderly.',
    surveillanceMethods: 'Multiplex respiratory RT-PCR; RSV-A/B F-protein sequencing.',
    ipc: {
      isolation: 'Contact + Droplet Precautions (Strict NICU Cohorting)',
      measures: 'Gown, gloves & surgical mask/eye protection; dedicated stethoscopes & pulse oximeters in NICUs; cohort infected infants; Nirsevimab / maternal RSVpreF prophylaxis.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC HICPAC RSV Precautions'
    },
    sts: [
      { code: 'RSV-A (ON1) & RSV-B (BA)', genes: ['F-protein'], resistantTo: ['Palivizumab/Nirsevimab (rare site-Ø escape)'], treatments: ['Nirsevimab (infant passive prophylaxis)', 'Maternal/Elderly RSV vaccines', 'Supportive O2/hydration'], notes: 'Co-circulating seasonal clades.' }
    ]
  },
  {
    id: 'hbv-hcv', pathogenClass: 'VIRUSES', name: 'Hepatitis B & C (HBV / HCV)',
    phenotype: 'Bloodborne Healthcare-Associated Viral Pathogens',
    frameworks: {},
    aliases: ['hepatitis', 'hbv', 'hcv', 'التهاب الكبد'],
    riskSummary: 'WHO Global Elimination Target | Core IPC Bloodborne Priority',
    spreadMetric: 'Parenteral, hemodialysis, unsafe injections & vertical transmission',
    endemicRegions: 'Global; high healthcare/hemodialysis vigilance in MENA, Africa & Asia.',
    searchQuery: '("Hepatitis B" OR "Hepatitis C" OR "HBV" OR "HCV") AND ("hemodialysis" OR "IPC" OR "nosocomial" OR "genotype")',
    transmission: 'Percutaneous blood/needlestick, unsafe injections, dialysis & vertical/sexual.',
    setting: 'Hemodialysis units, blood banks, dental/surgical clinics & obstetrics.',
    cfr: 'Chronic cirrhosis & hepatocellular carcinoma mortality',
    riskFactors: 'Hemodialysis, unscreened blood, multi-dose vial reuse, sharps injuries, IVDU.',
    surveillanceMethods: 'HBsAg/anti-HCV ELISA + HBV DNA / HCV RNA PCR; genotype & resistance sequencing.',
    ipc: {
      isolation: 'Standard Precautions + Hemodialysis & Safe-Injection IPC',
      measures: 'NEVER reuse syringes or multi-dose vials across patients; dedicated dialysis machines/stations for HBsAg+ patients; universal HCW Hepatitis B vaccination & post-exposure PEP; NAT blood-bank screening.',
      referenceKey: 'CDC_ISO', referenceLabel: 'WHO Safe Injection & CDC Dialysis IPC'
    },
    sts: [
      { code: 'HBV Genotypes A–H (rtM204V)', genes: ['NS5A / RT'], resistantTo: ['Lamivudine / Entecavir (if rtM204V+)'], treatments: ['Tenofovir (TDF / TAF — high barrier)', 'HBV birth-dose + HCW vaccine'], notes: 'Genotype D predominates in Libya and the Mediterranean.' },
      { code: 'HCV Genotypes 1–6 (G4 MENA)', genes: ['NS5A / RT'], resistantTo: ['Older interferon / NS5A Y93H RAS'], treatments: ['Sofosbuvir-velpatasvir (pangenotypic DAA >95% cure)', 'Glecaprevir-pibrentasvir'], notes: 'Genotype 4 & 1 predominate in Egypt, Libya & North Africa.' }
    ]
  },
  {
    id: 'mpox-mpxv', pathogenClass: 'VIRUSES', name: 'Mpox (MPXV)',
    phenotype: 'Clade I / II Orthopoxvirus (WHO PHEIC)',
    frameworks: {},
    aliases: ['mpox', 'monkeypox', 'جدري القردة'],
    riskSummary: 'WHO PHEIC Priority | Clade Ib Alert',
    spreadMetric: 'Close skin/mucosal contact, household & sexual networks',
    endemicRegions: 'Central/West Africa (Clade I/II); global Clade IIb & emerging Clade Ib exportations.',
    searchQuery: '("Mpox" OR "Monkeypox") AND ("clade" OR "tecovirimat" OR "IPC" OR "outbreak")',
    transmission: 'Direct lesion/body-fluid contact, contaminated bedding/linens & respiratory droplets.',
    setting: 'Community households, STI clinics & isolation wards.',
    cfr: '<0.2% Clade IIb; 1–10% Clade I (higher in children/HIV)',
    riskFactors: 'Close physical/sexual contact with lesions, caregiving without PPE, advanced HIV.',
    surveillanceMethods: 'Lesion swab clade-specific RT-PCR; F13L tecovirimat resistance WGS.',
    ipc: {
      isolation: 'Contact + Airborne/Droplet Precautions (Single Room until All Lesions Crust & Heal)',
      measures: 'Gown, gloves, N95 & eye protection; avoid shaking contaminated bed linens (aerosolizes scabs); autoclave/seal waste; JYNNEOS (MVA-BN) PEP within 4 days.',
      referenceKey: 'CDC_ISO', referenceLabel: 'WHO Mpox IPC & CDC Healthcare Guidance'
    },
    sts: [
      { code: 'Clade Ia / Clade Ib', genes: ['F13L'], resistantTo: ['Tecovirimat (if F13L mutated)'], treatments: ['Supportive lesion/pain care', 'JYNNEOS vaccine', 'Cidofovir/Brincidofovir (severe)'], notes: 'Clade Ib driving rapid DRC and cross-border household/sexual spread.' },
      { code: 'Clade IIb', genes: ['F13L'], resistantTo: ['Tecovirimat (rare F13L in HIV)'], treatments: ['Supportive care', 'JYNNEOS vaccination'], notes: 'Responsible for the 2022–2024 global multi-country outbreak.' }
    ]
  },

  // ==================== PARASITES (ENDEMIC & AMR) ====================
  {
    id: 'pfalciparum-amr', pathogenClass: 'PARASITES', name: 'Plasmodium falciparum',
    phenotype: 'Artemisinin & Antimalarial-Resistant Malaria',
    frameworks: {},
    aliases: ['malaria', 'plasmodium', 'falciparum', 'ملاريا', 'الملاريا'],
    riskSummary: 'WHO Top Global Parasite | >600k Deaths/Yr | Pfkelch13 Alert',
    spreadMetric: 'Anopheles mosquito vector (R0 variable 2–100+ by endemicity)',
    endemicRegions: 'Sub-Saharan Africa (>94% burden), S.E. Asia; imported cases in Libya/North Africa.',
    searchQuery: '("Plasmodium falciparum") AND ("artemisinin" OR "kelch13" OR "Pfkelch13" OR "resistance" OR "malaria")',
    transmission: 'Female Anopheles mosquito bite; rare blood transfusion & congenital transmission.',
    setting: 'Endemic rural/peri-urban zones & travel/migration-linked hospitals.',
    cfr: '<0.5% prompt ACT; 15–20% in severe cerebral malaria',
    riskFactors: 'Lack of bed nets/vector control, pregnancy, under-5 age, non-immune travelers/migrants.',
    surveillanceMethods: 'Giemsa thick/thin smear & HRP2/pLDH RDT; Pfkelch13 / Pfcrt / pfhrp2 deletion PCR.',
    ipc: {
      isolation: 'Standard Precautions + Universal Blood-Donor Screening + Vector Protection',
      measures: 'Screen blood donors for malaria in endemic/transit areas; insect-screened wards/ITNs to prevent hospital-acquired Anopheles transmission; safe needle/lancet handling.',
      referenceKey: 'WHO_MALARIA', referenceLabel: 'WHO Guidelines for Malaria & Pfkelch13 Surveillance'
    },
    sts: [
      { code: 'Pfkelch13 Mutant Clades (R561H / C580Y / A675V)', genes: ['Pfkelch13', 'Pfcrt'], resistantTo: ['Chloroquine', 'Sulfadoxine-pyrimethamine', 'Artemisinin (partial delayed clearance)'], treatments: ['Artemether-lumefantrine (monitor efficacy)', 'IV Artesunate (severe malaria)', 'Triple ACTs (under deployment)'], notes: 'Independent Pfkelch13 emergence in East Africa (Rwanda/Uganda/Eritrea) is a major WHO threat.' },
      { code: 'pfhrp2/3-Deleted Lineages', genes: ['Pfcrt'], resistantTo: ['Evades HRP2-based Rapid Diagnostic Tests (false negatives!)'], treatments: ['Artemether-lumefantrine', 'Microscopy / non-HRP2 pLDH RDTs'], notes: 'Diagnostic-escape parasites expanding in Horn of Africa.' }
    ]
  },
  {
    id: 'leishmania-spp', pathogenClass: 'PARASITES', name: 'Leishmania spp.',
    phenotype: 'Cutaneous & Visceral Leishmaniasis (North Africa Endemic)',
    frameworks: {},
    aliases: ['leishmania', 'leishmaniasis', 'ليشمانيا', 'الليشمانيا'],
    riskSummary: 'WHO NTD Priority | Major Endemic Burden in Libya & MENA',
    spreadMetric: 'Phlebotomus sandfly vector outbreaks (seasonal autumn/winter surges)',
    endemicRegions: 'Libya (Bani Walid, Tawergha, Jabal Nafusa, Sirte), Tunisia, Algeria, Syria, E. Africa & S. Asia.',
    searchQuery: '("Leishmania" OR "leishmaniasis") AND ("Libya" OR "North Africa" OR "resistance" OR "miltefosine" OR "antimonial")',
    transmission: 'Female Phlebotomus sandfly bite (rodent/canine reservoirs); rare needle/transfusion.',
    setting: 'Rural/peri-urban cutaneous ulcers (CL) & fatal systemic visceral disease (VL).',
    cfr: 'CL non-fatal (scarring); VL >95% fatal if untreated',
    riskFactors: 'Conflict/displacement, mud/cracked housing near rodent burrows, lack of bed nets, HIV.',
    surveillanceMethods: 'Skin scraping/bone marrow Giemsa microscopy; kDNA/ITS1 PCR species typing; antimony/miltefosine susceptibility.',
    ipc: {
      isolation: 'Standard Precautions + Wound Care + Sandfly Vector & Blood Safety Control',
      measures: 'Cover active cutaneous lesions; safe disposal of wound dressings; screen blood donors in VL-endemic regions; fine-mesh insecticide-treated nets & residual spraying.',
      referenceKey: 'WHO_LEISH', referenceLabel: 'WHO Leishmaniasis Control & Libya NTD Surveillance'
    },
    sts: [
      { code: 'L. major / L. tropica (Cutaneous CL)', genes: ['kDNA / ITS1'], resistantTo: ['Pentavalent antimonials (emerging L. tropica resistance)'], treatments: ['Liposomal Amphotericin B / Intralesional Antimonials', 'Miltefosine (oral)', 'Cryotherapy / Thermotherapy'], notes: 'L. major (zoonotic) & L. tropica (anthroponotic) are major public health burdens across Libya & Maghreb.' },
      { code: 'L. infantum / L. donovani (Visceral VL)', genes: ['kDNA / ITS1'], resistantTo: ['Pentavalent antimonials (high resistance in Bihar/S. Asia)', 'Miltefosine (LdMT mutations)'], treatments: ['Liposomal Amphotericin B (preferred)', 'Miltefosine + Paromomycin'], notes: 'L. infantum circulates in the Mediterranean Basin with canine reservoirs.' }
    ]
  },
  {
    id: 'toxoplasma-gondii', pathogenClass: 'PARASITES', name: 'Toxoplasma gondii',
    phenotype: 'Congenital & Immunocompromised Apicomplexan',
    frameworks: {},
    aliases: ['toxoplasma', 'toxoplasmosis', 'داء القطط'],
    riskSummary: 'High Maternal-Fetal & Transplant IPC Priority',
    spreadMetric: 'Foodborne tissue cysts & feline oocyst contamination (~30% global seroprevalence)',
    endemicRegions: 'Worldwide; higher seroprevalence in Latin America, Europe & MENA.',
    searchQuery: '("Toxoplasma gondii" OR "toxoplasmosis") AND ("congenital" OR "pregnancy" OR "transplant" OR "genotype")',
    transmission: 'Undercooked meat cysts, cat-litter oocysts, vertical congenital & organ transplant.',
    setting: 'Prenatal clinics, HIV/AIDS neuro-opportunistic care & transplant units.',
    cfr: 'Severe congenital hydrocephalus/chorioretinitis; fatal CNS disease in untreated AIDS',
    riskFactors: 'Seronegative pregnancy, raw meat/unwashed produce, gardening/cat litter, HSCT/heart transplant.',
    surveillanceMethods: 'IgG/IgM avidity serology; amniotic fluid/CSF B1/SAG1 PCR.',
    ipc: {
      isolation: 'Standard Precautions + Transplant Donor/Recipient Screening & Food Safety',
      measures: 'Serologic donor/recipient screening before heart/HSCT transplant (TMP-SMX prophylaxis); prenatal counseling on cooking meat >67°C & wearing gloves for cat litter/gardening.',
      referenceKey: 'CDC_ISO', referenceLabel: 'CDC Toxoplasmosis Prevention & Transplant IPC'
    },
    sts: [
      { code: 'Clonal Type II / Type I-III', genes: ['SAG1'], resistantTo: ['Macrolides alone ineffective for CNS (spiramycin only prevents placental transfer)'], treatments: ['Pyrimethamine + Sulfadiazine + Leucovorin', 'Spiramycin (1st-trimester maternal prophylaxis)', 'TMP-SMX (AIDS/transplant prophylaxis)'], notes: 'Type II predominates in Europe/N. Africa; atypical virulent strains in S. America.' }
    ]
  },
  {
    id: 'schistosoma-spp', pathogenClass: 'PARASITES', name: 'Schistosoma spp.',
    phenotype: 'Freshwater Trematode (Praziquantel Monitoring)',
    frameworks: {},
    aliases: ['schistosoma', 'bilharzia', 'البلهارسيا'],
    riskSummary: 'WHO NTD Priority | >250M Requiring Preventive Chemotherapy',
    spreadMetric: 'Freshwater snail (Biomphalaria/Bulinus) focal transmission',
    endemicRegions: 'Sub-Saharan Africa, Nile Valley/Egypt, Middle East & parts of S. America.',
    searchQuery: '("Schistosoma" OR "schistosomiasis") AND ("praziquantel" OR "resistance" OR "surveillance")',
    transmission: 'Skin penetration by cercariae in snail-infested freshwater.',
    setting: 'Rural agricultural/irrigation communities.',
    cfr: 'Chronic portal hypertension, bladder fibrosis & squamous bladder carcinoma',
    riskFactors: 'Freshwater bathing/irrigation, lack of sanitation/WASH.',
    surveillanceMethods: 'Kato-Katz stool / urine filtration microscopy; CCA/CAA antigen; SmSULT/TRPM markers.',
    ipc: {
      isolation: 'Standard Precautions + WASH Sanitation & Snail Control',
      measures: 'Not person-to-person contagious; prevent urine/fecal contamination of freshwater; mass praziquantel MDA & snail habitat management.',
      referenceKey: 'CDC_ISO', referenceLabel: 'WHO Schistosomiasis Control Guidelines'
    },
    sts: [
      { code: 'S. mansoni / S. haematobium', genes: ['SmSULT'], resistantTo: ['Oxamniquine (SmSULT)', 'Reduced praziquantel cure rates monitored'], treatments: ['Praziquantel (single-day oral)', 'WASH + snail control'], notes: 'Monitor reduced praziquantel efficacy in high-MDA regions.' }
    ]
  }
];

/* ============================================================================
   STUDY DESIGNS & COUNTRY ALIASES
   ============================================================================ */
const STUDY_DESIGNS = [
  { id: 'ALL', label: 'All Designs', queryClause: '', color: '#38BDF8' },
  { id: 'PREVALENCE', label: 'Prevalence / Survey', queryClause: ' AND ("prevalence" OR "cross-sectional" OR "surveillance" OR "epidemiology" OR "incidence")', color: '#22D3EE' },
  { id: 'OUTBREAK', label: 'Outbreak', queryClause: ' AND ("outbreak" OR "cluster" OR "nosocomial transmission" OR "hospital transmission")', color: '#F43F5E' },
  { id: 'RISK', label: 'Risk Factors / Cohort', queryClause: ' AND ("risk factor" OR "case-control" OR "cohort" OR "mortality" OR "multivariate")', color: '#F59E0B' },
  { id: 'GENOMIC', label: 'Genomic / MLST', queryClause: ' AND ("MLST" OR "sequence type" OR "whole-genome" OR "WGS" OR "phylogenetic" OR "resistance gene" OR "clade")', color: '#A78BFA' },
  { id: 'META', label: 'Meta-Analysis / Review', queryClause: ' AND ("systematic review" OR "meta-analysis")', color: '#10B981' }
];

function classifyPaperStudyDesigns(paper) {
  const text = `${String(paper?.title || '').replace(/<[^>]*>/g, ' ')} ${String(paper?.abstractText || '').replace(/<[^>]*>/g, ' ')}`.toLowerCase();
  const badges = [];
  if (/\b(meta-analysis|systematic review|scoping review)\b/.test(text)) badges.push({ label: 'Meta-Analysis / Review', bg: 'rgba(16,185,129,0.14)', border: 'rgba(16,185,129,0.4)', text: '#6EE7B7' });
  if (/\b(outbreak|cluster investigation|epidemic spread|clonal spread|ward transmission)\b/.test(text)) badges.push({ label: 'Outbreak Investigation', bg: 'rgba(244,63,94,0.14)', border: 'rgba(244,63,94,0.4)', text: '#FDA4AF' });
  if (/\b(case-control|cohort|risk factor|multivariate|logistic regression|odds ratio|hazard ratio)\b/.test(text)) badges.push({ label: 'Risk Factors / Cohort', bg: 'rgba(245,158,11,0.14)', border: 'rgba(245,158,11,0.4)', text: '#FCD34D' });
  if (/\b(whole-genome|whole genome|wgs|mlst|sequence type|phylogen|genomic surveillance|cgmlst|clade)\b/.test(text)) badges.push({ label: 'Genomic / Molecular', bg: 'rgba(167,139,250,0.15)', border: 'rgba(167,139,250,0.4)', text: '#C4B5FD' });
  if (/\b(prevalence|cross-sectional|retrospective|surveillance|epidemiolog|frequency|rate)\b/.test(text)) badges.push({ label: 'Prevalence / Surveillance', bg: 'rgba(34,211,238,0.14)', border: 'rgba(34,211,238,0.38)', text: '#67E8F9' });
  if (badges.length === 0) badges.push({ label: 'Clinical / Microbiological', bg: 'rgba(148,163,184,0.12)', border: 'rgba(148,163,184,0.3)', text: '#CBD5E1' });
  return badges.slice(0, 2);
}

const COUNTRY_ALIASES = {
  'United States of America': '("United States" OR "USA")', 'United States': '("United States" OR "USA")',
  'United Kingdom': '("United Kingdom" OR "UK")', 'Russian Federation': '("Russia" OR "Russian Federation")',
  'Russia': '("Russia" OR "Russian Federation")', 'Republic of Korea': '("South Korea" OR "Republic of Korea")',
  'South Korea': '("South Korea" OR "Republic of Korea")', 'Iran': '"Iran"', 'Iran (Islamic Republic of)': '"Iran"',
  'Türkiye': '("Turkey" OR "Türkiye")', 'Turkey': '("Turkey" OR "Türkiye")',
  'United Arab Emirates': '("United Arab Emirates" OR "UAE")', 'Syria': '"Syria"', 'Syrian Arab Republic': '"Syria"',
  'Dem. Rep. Congo': '("Democratic Republic of the Congo" OR "DRC")', 'Czechia': '("Czech Republic" OR "Czechia")',
  'Viet Nam': '"Vietnam"', 'Lao PDR': '"Laos"', 'Côte d\'Ivoire': '("Ivory Coast" OR "Cote d\'Ivoire")',
  'S. Sudan': '"South Sudan"', 'Central African Rep.': '"Central African Republic"',
  'Dominican Rep.': '"Dominican Republic"', 'Eq. Guinea': '"Equatorial Guinea"',
  'Bosnia and Herz.': '"Bosnia and Herzegovina"', 'Macedonia': '("North Macedonia" OR "Macedonia")',
  'eSwatini': '("Eswatini" OR "Swaziland")'
};


