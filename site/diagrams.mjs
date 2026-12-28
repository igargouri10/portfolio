// Draft architecture diagrams, one per project, built only from facts already in data.mjs.
// Each layer is a row; arrows run top to bottom between rows. Verify before treating as final.
export const DIAGRAMS = {
  kitchen: { kind: 'Architecture', layers: [
    ['Source', ['Kroger shelf prices']],
    ['Pipeline', ['Python collector', 'dbt models + tests']],
    ['Data', ['PostgreSQL (Supabase)', 'Row-level security']],
    ['App', ['Next.js planner + shopping list']],
  ] },
  elt: { kind: 'Pipeline', layers: [
    ['Source', ['Football data APIs']],
    ['Orchestrate', ['Airflow', 'Amazon S3']],
    ['Warehouse', ['DuckDB', 'Snowflake']],
    ['Test layers', ['dbt tests', 'LLM semantic checks (GPT-4.1-mini)']],
    ['Result', ['Baseline 7/16, expanded 16/16, with LLM 16/16']],
  ] },
  lifestyle: { kind: 'Learning loop', layers: [
    ['Simulator', ['Gymnasium 60-day person']],
    ['Agents', ['DQN', 'PPO (Stable-Baselines3, PyTorch)']],
    ['Guard', ['Safety layer clips unsafe actions']],
    ['Delivery', ['ONNX model in the browser']],
  ] },
  wardrobe: { kind: 'Architecture', layers: [
    ['Device', ['Photos', 'Body measurements']],
    ['On-device ML', ['transformers.js cut-out']],
    ['App', ['Next.js + TypeScript', 'three.js mannequin']],
    ['Data', ['Cited style + size-chart data (dbt, DuckDB)', 'eBay Browse API']],
  ] },
  dam3a: { kind: 'Architecture', layers: [
    ['Source', ['API-Football']],
    ['Backend', ['Supabase Postgres', 'Row-level security', 'Scoring after each match']],
    ['App', ['Next.js + TypeScript']],
    ['Player', ['Predict', 'Fantasy squad', 'Leaderboards']],
  ] },
  skinshop: { kind: 'Architecture', layers: [
    ['Client', ['TypeScript storefront (FR / AR / EN)']],
    ['API', ['ASP.NET Core', 'Server-side pricing']],
    ['Data', ['PostgreSQL']],
    ['Ops', ['Docker', 'Staff admin']],
  ] },
  potato: { kind: 'Data flow', layers: [
    ['Input', ['Defect-report PDFs', 'Batch QC records']],
    ['Extract', ['PDF extraction (Python)']],
    ['Match', ['PO + line + batch + plant']],
    ['Output', ['Quality status + reasons']],
  ] },
  curriculum: { kind: 'Data model', layers: [
    ['Data', ['Degree plans (JSON)']],
    ['Graph', ['Courses, prerequisites, blocked courses']],
    ['View', ['Hover to trace', 'Longest prerequisite chain']],
  ] },
  lakehouse: { kind: 'Medallion', layers: [
    ['Bronze', ['Raw StatsBomb JSON in a Unity Catalog volume', 'Delta tables']],
    ['Silver', ['Flattened, typed events (PySpark)']],
    ['Gold', ['Shots, team-matches, player totals']],
    ['Gate', ['Quality checks task (Databricks Job)']],
  ] },
  youtube: { kind: 'ETL', layers: [
    ['Extract', ['YouTube Data API']],
    ['Transform', ['pandas cleaning']],
    ['Load', ['SQLite']],
    ['Serve', ['Streamlit dashboard']],
  ] },
  gradcam: { kind: 'Experiment', layers: [
    ['Train', ['Two classifiers: real vs Photoshop-edited']],
    ['Test', ['Stable Diffusion faces', 'FFHQ faces']],
    ['Explain', ['Grad-CAM agreement (TensorFlow)']],
  ] },
  elmakina: { kind: 'Realtime', layers: [
    ['Clients', ['Phones in a room (shared link)']],
    ['Transport', ['WebSockets']],
    ['Server', ['FastAPI game state', 'Bluffing card rules']],
  ] },
};
