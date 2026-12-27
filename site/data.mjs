// Single data source for the home page and the three role sites.
export const PROJECTS = {
  kitchen: {
    short: 'Kitchen Guide',
    title: 'Kitchen Guide', repo: 'kitchen-guide', live: 'https://kitchen-guide.vercel.app',
    video: 'walkthroughs/kitchen-guide.mp4', poster: 'walkthroughs/kitchen-guide.jpg',
    text: 'Plans a week of dinners and prices one shopping list at the shopper’s own supermarket. A daily pipeline collects Kroger shelf prices, with data-quality checks and row-level security tests in CI.',
    results: '46/46 dbt tests passing; 930 anomalous prices quarantined',
    stack: ['Python', 'dbt', 'PostgreSQL (Supabase)', 'Next.js'],
  },
  elt: {
    short: 'ELT Testing',
    title: 'Data-quality testing for an ELT pipeline', repo: 'football-analytics-platform',
    video: 'walkthroughs/football-elt.mp4', poster: 'walkthroughs/football-elt.jpg',
    paper: 'https://arxiv.org/abs/2605.20500',
    text: 'Multi-layer tests on a football-data ELT pipeline, with manual and LLM-generated semantic checks. The baseline tests caught 7 of 16 injected anomalies. Expanded manual tests caught all 16, and so did manual plus LLM-generated tests. Published at ICSEng 2026.',
    results: 'Injected anomalies caught: baseline 7 of 16; expanded manual 16; manual plus LLM 16',
    stack: ['Airflow', 'dbt', 'DuckDB', 'Snowflake', 'Amazon S3', 'GPT-4.1-mini'],
  },
  lakehouse: {
    short: 'Lakehouse',
    title: 'StatsBomb lakehouse on Databricks', repo: 'statsbomb-lakehouse',
    live: 'https://public.tableau.com/app/profile/ismail.gargouri/viz/WorldCup2022ShotsandxGStatsBombLakehouse/WorldCup2022xG',
    video: 'walkthroughs/statsbomb-lakehouse.mp4', poster: 'walkthroughs/statsbomb-lakehouse.jpg',
    text: 'PySpark medallion pipeline on Databricks for all 64 matches of the 2022 World Cup: bronze, silver and gold Delta tables in Unity Catalog, run as a 4-task Databricks Job that ends in a data-quality gate. The gold tables feed a Tableau Public xG dashboard.',
    results: '234,637 events; event goals reconciled with all 64 official scores',
    stack: ['PySpark', 'Databricks', 'Delta Lake', 'Unity Catalog', 'Tableau Public', 'StatsBomb open data', 'pytest'],
  },
  lifestyle: {
    short: 'Safe RL',
    title: 'Safe recommendations with reinforcement learning', repo: 'healthy-lifestyle-rl',
    live: 'https://igargouri10.github.io/healthy-lifestyle-rl/',
    video: 'walkthroughs/healthy-lifestyle-rl.mp4', poster: 'walkthroughs/healthy-lifestyle-rl.jpg',
    text: 'A simulated 60-day nutrition, sleep and activity planner. DQN and PPO agents learn adjustments; a safety layer clips anything unsafe. Research simulation, not medical advice.',
    stack: ['Python', 'Gymnasium', 'PyTorch', 'Stable-Baselines3', 'Optuna', 'ONNX'],
  },
  wardrobe: {
    short: 'Wardrobe',
    title: 'Wardrobe Assistant', repo: 'wardrobe-app', live: 'https://wardrobe-drawer-assistant.vercel.app',
    video: 'walkthroughs/wardrobe-assistant.mp4', poster: 'walkthroughs/wardrobe-assistant.jpg',
    text: 'Keeps a wardrobe in the browser. Add clothes from photos, cut out on the device. Suggests outfits for six occasions, in menswear and womenswear, based on cited style guidance, and names missing pieces. Shows the outfit on a plain 3D mannequin shaped from your measurements, where any piece can be swapped. Gives your size at other brands from cited size charts. Photos and body measurements never leave the device.',
    stack: ['Next.js', 'TypeScript', 'transformers.js (on-device ML)', 'three.js', 'dbt', 'DuckDB', 'eBay Browse API', 'Playwright'],
  },
  dam3a: {
    short: 'Dam3a',
    title: 'Dam3a', repo: 'dam3a', live: 'https://football-prediction-platform-live.vercel.app',
    video: 'walkthroughs/dam3a.mp4', poster: 'walkthroughs/dam3a.jpg',
    text: 'Football prediction game across 12 competitions. Players predict each match, order the final table and pick season winners, build a 16-player fantasy squad, and follow a live centre, leaderboards and an analytics explorer. Predictions lock at kickoff, row-level security protects every user, and scoring runs automatically after each match.',
    stack: ['Next.js', 'TypeScript', 'Supabase', 'Postgres', 'API-Football'],
  },
  skinshop: {
    short: 'SkinShop',
    title: 'SkinShop', repo: 'skinshop',
    video: 'walkthroughs/skinshop.mp4', poster: 'walkthroughs/skinshop.jpg',
    text: 'Beauty e-commerce store for Tunisia in French, Arabic and English. Guest and account checkout with server-side pricing, rewards points and a staff admin.',
    stack: ['ASP.NET Core', 'TypeScript', 'PostgreSQL', 'Docker'],
  },
  potato: {
    short: 'Traceability',
    title: 'Batch quality traceability', repo: 'potato-quality-inspection',
    video: 'walkthroughs/potato-quality.mp4', poster: 'walkthroughs/potato-quality.jpg',
    text: 'Reads defect-report PDFs, matches each one to its batch-level QC record by PO, line, batch and plant, and returns a quality status with the reasons behind it.',
    stack: ['Python', 'pandas', 'PDF extraction'],
  },
  curriculum: {
    short: 'Degree Plans',
    title: 'Degree-plan analytics for UND', repo: 'und-curricular-analytics',
    video: 'walkthroughs/und-curricular.mp4', poster: 'walkthroughs/und-curricular.jpg',
    text: 'Interactive map of UND degree plans: hover a course to see its prerequisites and the courses it blocks, and find the longest prerequisite chain.',
    stack: ['JavaScript', 'JSON data model'],
  },
  youtube: {
    short: 'YouTube ETL',
    title: 'YouTube channel ETL and dashboard', repo: 'youtube-etl-project',
    video: 'walkthroughs/youtube-etl.mp4', poster: 'walkthroughs/youtube-etl.jpg',
    text: 'ETL pipeline that pulls a channel\'s recent uploads from the YouTube Data API, cleans them with pandas, loads them into SQLite and serves a Streamlit dashboard.',
    stack: ['Python', 'pandas', 'SQLite', 'Streamlit'],
  },
  gradcam: {
    short: 'AI Faces',
    title: 'Do AI-face detectors generalise?', repo: 'grad-cam-cross-generator-detection',
    video: 'walkthroughs/gradcam-detection.mp4', poster: 'walkthroughs/gradcam-detection.jpg',
    text: 'Paper with Reda Assif and Tarek Elderini: two face classifiers trained on real and Photoshop-edited photos, tested on Stable Diffusion and FFHQ faces, asking whether Grad-CAM agreement shows a model is reliable.',
    stack: ['Python', 'TensorFlow', 'Grad-CAM'],
  },
  elmakina: {
    short: 'Elmakina',
    title: 'Elmakina', repo: 'elmakina', live: 'https://elmakina-live.onrender.com',
    video: 'walkthroughs/elmakina.mp4', poster: 'walkthroughs/elmakina.jpg',
    text: 'Real-time multiplayer bluffing card game: create a room, share the link, play from any phone.',
    stack: ['Python', 'FastAPI', 'WebSockets'],
  },
};

// "Twelve", for running text: the number of projects in words, so the copy cannot fall behind the data.
const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen', 'Twenty'];
export const PROJECT_COUNT = WORDS[Object.keys(PROJECTS).length] ?? String(Object.keys(PROJECTS).length);

export const ROLES = {
  'data-analyst': {
    title: 'Data Analyst & BI',
    lede: 'Data quality and BI analyst who automates SAP, Fusionware and Power BI quality reporting and tests the data before anyone sees it.',
    resume: 'resumes/Ismail_Gargouri_Resume_Data_Analyst_BI.pdf',
    order: ['kitchen', 'potato', 'elt', 'curriculum', 'lifestyle', 'lakehouse', 'wardrobe', 'skinshop', 'dam3a', 'elmakina', 'gradcam', 'youtube'],
    skills: [
      { group: 'Analysis & BI', items: ['SQL', 'Power BI', 'Tableau', 'Excel (pivot tables)', 'Python (pandas)'] },
      { group: 'Data quality', items: ['Data validation', 'Data reconciliation', 'Anomaly detection', 'dbt tests', 'Batch traceability'] },
      { group: 'Systems', items: ['SAP', 'Fusionware', 'Databricks', 'PostgreSQL', 'Snowflake', 'Git', 'Docker'] },
      { group: 'Statistics', items: ['Forecasting', 'Time-series validation', 'Confidence intervals'] },
    ],
  },
  'data-engineer': {
    title: 'Data Engineer',
    lede: 'Data engineer who builds batch pipelines end to end: API ingestion, dbt models, scheduled runs and data-quality gates.',
    resume: 'resumes/Ismail_Gargouri_Resume_Data_Engineer.pdf',
    order: ['kitchen', 'elt', 'youtube', 'potato', 'lifestyle', 'lakehouse', 'wardrobe', 'skinshop', 'dam3a', 'elmakina', 'gradcam', 'curriculum'],
    skills: [
      { group: 'Languages', items: ['Python (pandas)', 'SQL'] },
      { group: 'Pipelines', items: ['PySpark', 'Databricks Jobs', 'Apache Airflow', 'dbt', 'GitHub Actions (scheduled pipelines, CI/CD)', 'REST API ingestion'] },
      { group: 'Storage', items: ['Databricks (Delta Lake, Unity Catalog)', 'Snowflake', 'PostgreSQL', 'DuckDB', 'SQLite', 'AWS S3'] },
      { group: 'Data quality', items: ['dbt tests', 'pgTAP', 'pytest', 'Anomaly detection', 'Cross-store reconciliation'] },
      { group: 'Tools', items: ['Git', 'Docker', 'Power BI', 'Excel', 'SAP'] },
    ],
  },
  'football-data': {
    title: 'Football Data',
    lede: 'Football data analyst and engineer whose M.S. thesis evaluated 13 forecasting models on 2,280 Premier League and La Liga fixtures.',
    resume: 'resumes/Ismail_Gargouri_Resume_Football_Data.pdf',
    order: ['elt', 'dam3a', 'kitchen', 'youtube', 'lakehouse', 'wardrobe', 'skinshop', 'elmakina', 'gradcam', 'lifestyle', 'potato', 'curriculum'],
    skills: [
      { group: 'Languages', items: ['Python (pandas, NumPy)', 'SQL'] },
      { group: 'Football data', items: ['StatsBomb open data', 'FBref', 'Opta', 'Wyscout', 'API-Football', 'Expected goals (xG)'] },
      { group: 'Data engineering', items: ['PySpark', 'Databricks', 'Apache Airflow', 'dbt', 'DuckDB', 'Snowflake', 'PostgreSQL', 'Git', 'Docker', 'GitHub Actions'] },
      { group: 'Analytics', items: ['Power BI', 'Excel (pivot tables)', 'Streamlit', 'Forecasting', 'Time-series validation', 'Bootstrap confidence intervals'] },
    ],
    extra: 'M.S. thesis: Beyond the Scoreline, a context-aware ML framework for evaluating football team performance under data-quality faults (defended Nov 2026). Public football analytics video series: 19 YouTube videos.',
  },
};

export const LINKS = {
  linkedin: 'https://www.linkedin.com/in/ismail-gargouri/',
  youtube: 'https://www.youtube.com/@ismail.gargouri',
  github: 'https://github.com/igargouri10',
  paper: 'https://arxiv.org/abs/2605.20500',
};

export const STATUS = 'Authorized to work in the U.S. Open to relocation.';

export const PAPERS = [
  {
    title: 'A Multi-Layer Testing Framework for Automated Data Quality Assurance in Cloud-Native ELT Pipelines',
    venue: 'ICSEng 2026', href: 'https://arxiv.org/abs/2605.20500',
  },
  {
    title: 'Beyond the Scoreline: A Context-Aware ML Framework for Evaluating Football Team Performance Under Data-Quality Faults',
    venue: 'M.S. thesis, University of North Dakota, 2026',
  },
];
