// Checks that the database matches the code: PREPAREs every static SQL
// statement in src/ (nothing is executed) and reports missing tables or
// columns and type mismatches. Run it after `npm run migrate` and before
// pushing a schema change.
//
// Usage: npm run check-schema
// Exit code 1 when a problem is found.
//
// Queries built at runtime (`${...}` inside the SQL) are skipped; exercise
// those through their endpoints.
const fs = require('fs');
const path = require('path');
const pool = require('../src/config/db');

const SRC = path.join(__dirname, '../src');
const PROBLEM_CODES = {
    '42703': 'undefined column',
    '42P01': 'undefined table',
    '42883': 'operator/function mismatch',
    '42804': 'datatype mismatch',
    '42702': 'ambiguous column',
    '22P02': 'invalid literal for column type',
    '42846': 'cannot cast',
    '42P10': 'ON CONFLICT without a unique index',
};

const jsFiles = (dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const p = path.join(dir, entry.name);
        if (entry.isDirectory()) return entry.name === 'migrations' ? [] : jsFiles(p);
        return entry.name.endsWith('.js') ? [p] : [];
    });

const main = async () => {
    const client = await pool.connect();
    let checked = 0;
    let skipped = 0;
    const problems = [];

    try {
        for (const file of jsFiles(SRC)) {
            const code = fs.readFileSync(file, 'utf8');
            for (const m of code.matchAll(/`([\s\S]*?)`|'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"/g)) {
                const sql = (m[1] ?? m[2] ?? m[3]).trim();
                if (!/^(with|select|insert|update|delete)\b/i.test(sql) || !/\b(from|into|set)\b/i.test(sql)) continue;
                if (sql.includes('${')) { skipped++; continue; }

                checked++;
                try {
                    await client.query(`PREPARE schema_check AS ${sql.replace(/;\s*$/, '')}`);
                    await client.query('DEALLOCATE schema_check');
                } catch (error) {
                    if (PROBLEM_CODES[error.code]) {
                        const line = code.slice(0, m.index).split('\n').length;
                        problems.push(`${path.relative(SRC, file)}:${line}  [${PROBLEM_CODES[error.code]}] ${error.message}`);
                    }
                    // Other errors (e.g. a fragment that is completed at runtime) are not schema problems.
                }
            }
        }
    } finally {
        client.release();
    }

    console.log(`Checked ${checked} SQL statements (${skipped} built at runtime were skipped).`);
    if (problems.length) {
        console.log(`\n${problems.length} schema problem(s):`);
        for (const p of problems) console.log(`  ${p}`);
        process.exitCode = 1;
    } else {
        console.log('No schema problems found.');
    }
};

main()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(() => pool.end());
