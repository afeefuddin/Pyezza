const { spawnSync } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const { readFileSync } = require("node:fs");
const { resolve } = require("node:path");
const { parseEnv } = require("node:util");

class CommandError extends Error {}

const usage = "Usage: node questions.cjs list <type> | insert-approved <type> < batch.json";
const repoRoot = resolve(__dirname, "../../../..");
const unconfirmed = "The database command could not be confirmed. If you ran an insert, list the question bank before retrying.";

function schemaEnum(schema, name) {
  const block = schema.match(new RegExp(`^enum ${name} \\{\\s*([\\s\\S]*?)^\\}`, "m"));
  if (!block) throw new CommandError(`Could not read ${name} from the Prisma schema.`);
  return [...block[1].matchAll(/^\s*(\w+)/gm)].map((match) => match[1]);
}

function databaseConfig() {
  let source;
  try {
    source = readFileSync(resolve(repoRoot, ".env.prod"), "utf8");
  } catch {
    throw new CommandError("Could not read the repository root .env.prod.");
  }

  try {
    const url = new URL(parseEnv(source).DATABASE_URL);
    if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname) {
      throw new Error();
    }
    const schema = url.searchParams.get("schema") || "public";
    return {
      schema: `"${schema.replaceAll('"', '""')}"`,
      env: {
        PATH: process.env.PATH,
        PGHOST: url.hostname.replace(/^\[|\]$/g, ""),
        PGPORT: url.port || "5432",
        PGDATABASE: decodeURIComponent(url.pathname.slice(1)),
        PGUSER: decodeURIComponent(url.username),
        PGPASSWORD: decodeURIComponent(url.password),
        PGSSLMODE: url.searchParams.get("sslmode") || "require",
        PGSSLROOTCERT: url.searchParams.get("sslrootcert") ?? undefined,
        PGCLIENTENCODING: "UTF8",
        PGCONNECT_TIMEOUT: "10",
      },
    };
  } catch {
    throw new CommandError("Expected a PostgreSQL DATABASE_URL in .env.prod.");
  }
}

// Send user text as data without interpolating it into SQL literals.
function sqlText(value) {
  const encoded = Buffer.from(value).toString("base64");
  return `convert_from(decode('${encoded}', 'base64'), 'UTF8')`;
}

function query(sql, env) {
  const result = spawnSync("psql", ["-XqAtw", "-v", "ON_ERROR_STOP=1"], {
    input: sql,
    env,
    encoding: "utf8",
    timeout: 30000,
    maxBuffer: 16 * 1024 * 1024,
  });

  if (result.error?.code === "ENOENT") {
    throw new CommandError("Install the PostgreSQL psql client to run this tool.");
  }
  if (result.status !== 0) {
    // Keep psql diagnostics private. They can contain connection details or SQL.
    if (result.stderr?.includes("pyezza_duplicate_question")) {
      throw new CommandError("The batch contains a duplicate question. No rows were inserted.");
    }
    throw new CommandError(unconfirmed);
  }
  try {
    return JSON.parse(result.stdout);
  } catch {
    throw new CommandError(unconfirmed);
  }
}

function isHttpsUrl(value) {
  if (typeof value !== "string" || !value.startsWith("https://") || /\s/.test(value) || !URL.canParse(value)) {
    return false;
  }
  const url = new URL(value);
  return Boolean(url.hostname && !url.username && !url.password);
}

function approvedBatch(allowedTags) {
  let rows;
  try {
    rows = JSON.parse(readFileSync(0, "utf8"));
  } catch {
    throw new CommandError("Pass a JSON array of approved questions on stdin.");
  }
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new CommandError("Pass a nonempty array of approved questions.");
  }

  return rows.map((row, index) => {
    const { content, topic, gif } = row ?? {};
    const rowNumber = index + 1;
    if (typeof content !== "string" || content.length < 3 || content !== content.trim() || /[\r\n\u2028\u2029]/.test(content)) {
      throw new CommandError(`Row ${rowNumber} needs single-line content with no surrounding whitespace.`);
    }
    if (!Array.isArray(topic) || topic.some((tag) => !allowedTags.includes(tag))) {
      throw new CommandError(`Row ${rowNumber} needs a topic array containing only ${allowedTags.join(", ")}. Use [] for no tags.`);
    }
    if (gif !== null && !isHttpsUrl(gif)) {
      throw new CommandError(`Row ${rowNumber} needs an HTTPS gif URL or null.`);
    }
    return { content, topic, gif, public_id: randomBytes(9).toString("base64url") };
  });
}

function listQuestions(table, type) {
  return `
    BEGIN READ ONLY;
    SELECT coalesce(json_agg(bank ORDER BY id), '[]') FROM (
      SELECT id, content, topic, gif, active FROM ${table}
      WHERE type = ${type}
    ) AS bank;
    COMMIT;
  `;
}

function insertQuestions(table, schema, type, rows) {
  const payload = sqlText(JSON.stringify(rows));
  const normalize = (column) => `btrim(regexp_replace(lower(${column}), '[^[:alnum:]]+', ' ', 'g'))`;
  return `
    BEGIN;
    SET LOCAL lock_timeout = '5s';
    SET LOCAL statement_timeout = '15s';
    LOCK TABLE ${table} IN SHARE ROW EXCLUSIVE MODE;

    CREATE TEMP TABLE approved_questions ON COMMIT DROP AS
    SELECT * FROM jsonb_to_recordset(${payload}::jsonb)
    AS input(content text, topic text[], gif text, public_id text);

    DO $$ BEGIN
      IF EXISTS (
        SELECT 1 FROM approved_questions
        GROUP BY ${normalize("content")} HAVING count(*) > 1
      ) OR EXISTS (
        SELECT 1 FROM approved_questions AS draft
        JOIN ${table} AS existing
          ON ${normalize("existing.content")} = ${normalize("draft.content")}
        WHERE existing.type = ${type}
      ) THEN
        RAISE EXCEPTION 'pyezza_duplicate_question';
      END IF;
    END $$;

    INSERT INTO ${table} ("publicId", content, topic, gif, type, active, "updatedAt")
    SELECT public_id, content, topic::${schema}."MessageTemplateTags"[], gif, ${type}, true, now()
    FROM approved_questions;

    SELECT json_agg(saved ORDER BY id) FROM (
      SELECT id, saved.content, saved.topic, saved.gif, type, active
      FROM ${table} AS saved JOIN approved_questions AS draft ON saved."publicId" = draft.public_id
    ) AS saved;
    COMMIT;
  `;
}

function main() {
  const [command, type, ...extra] = process.argv.slice(2);
  if (!["list", "insert-approved"].includes(command) || !type || extra.length) {
    throw new CommandError(usage);
  }

  const prismaSchema = readFileSync(resolve(repoRoot, "packages/database/prisma/schema.prisma"), "utf8");
  const allowedTypes = schemaEnum(prismaSchema, "MessageTemplateType");
  if (!allowedTypes.includes(type)) {
    throw new CommandError(`Expected a question type of ${allowedTypes.join(", ")}.`);
  }
  const rows = command === "insert-approved" ? approvedBatch(schemaEnum(prismaSchema, "MessageTemplateTags")) : null;
  const { schema, env } = databaseConfig();
  const table = `${schema}."MessageTemplate"`;
  const typeValue = `${sqlText(type)}::${schema}."MessageTemplateType"`;
  const sql = rows ? insertQuestions(table, schema, typeValue, rows) : listQuestions(table, typeValue);
  const result = query(sql, env);
  if (rows && result?.length !== rows.length) {
    throw new CommandError("The saved row count could not be confirmed. List the question bank before retrying.");
  }
  process.stdout.write(`${JSON.stringify(result)}\n`);
}

try {
  main();
} catch (error) {
  process.stderr.write(`${error instanceof CommandError ? error.message : "Question tool failed."}\n`);
  process.exitCode = 1;
}
