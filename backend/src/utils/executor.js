const fs = require('fs');
const path = require('path');
const os = require('os');
const { v4: uuidv4 } = require('uuid');
const { exec } = require('child_process');

const TIMEOUT_MS = 5000;

function execPromise(command, options) {
  return new Promise((resolve) => {
    exec(command, options, (error, stdout, stderr) => {
      resolve({
        stdout: stdout || '',
        stderr: stderr || '',
        code: error ? (error.code || 1) : 0,
        killed: error ? error.killed : false,
      });
    });
  });
}

/**
 * Emulates the Piston API execution structure locally.
 * @param {string} language 'java', 'python', 'javascript', 'cpp', 'sql'
 * @param {Array<{name: string, content: string}>} files 
 * @param {string} stdin 
 */
async function executeCodeLocally(language, files, stdin) {
  const sessionId = uuidv4();
  const tempDir = path.join(os.tmpdir(), `lwf-exec-${sessionId}`);
  fs.mkdirSync(tempDir, { recursive: true });

  try {
    // 0. For Java: detect public class name before writing — filename must match
    if (language === 'java') {
      const classMatch = files[0].content.match(/public\s+class\s+(\w+)/);
      const className = classMatch ? classMatch[1] : 'Main';
      files = files.map((f, i) => ({
        ...f,
        name: i === 0 ? `${className}.java` : (f.name.includes('.') ? f.name : f.name + '.java')
      }));
    }

    // 1. Write all files to temp dir
    for (const file of files) {
      let fileName = file.name;
      // Provide default extensions if missing
      if (!fileName.includes('.')) {
        if (language === 'python') fileName += '.py';
        if (language === 'javascript') fileName += '.js';
        if (language === 'cpp' || language === 'c++') fileName += '.cpp';
      }
      fs.writeFileSync(path.join(tempDir, fileName), file.content);
    }

    // Write stdin to a file
    const stdinPath = path.join(tempDir, 'input.txt');
    fs.writeFileSync(stdinPath, stdin || '');
    const stdinRedir = stdin ? ` < input.txt` : '';

    let compileResult = null;
    let runCommand = '';

    // 2. Prepare compile and run commands
    if (language === 'java') {
      const classMatch = files[0].name.replace('.java', '');
      const compile = await execPromise('javac *.java', { cwd: tempDir, timeout: 10000 });
      if (compile.code !== 0) {
        return { compile: compile, run: null };
      }
      runCommand = `java ${classMatch}${stdinRedir}`;
    } else if (language === 'python') {
      const mainFile = files.find(f => f.name.includes('main'))?.name || files[0].name;
      const fn = mainFile.endsWith('.py') ? mainFile : `${mainFile}.py`;
      runCommand = `python3 ${fn}${stdinRedir}`;
    } else if (language === 'javascript') {
      const mainFile = files.find(f => f.name.includes('main'))?.name || files[0].name;
      const fn = mainFile.endsWith('.js') ? mainFile : `${mainFile}.js`;
      runCommand = `node ${fn}${stdinRedir}`;
    } else if (language === 'cpp' || language === 'c++') {
      const compile = await execPromise('g++ *.cpp -o main', { cwd: tempDir, timeout: 10000 });
      if (compile.code !== 0) {
        return { compile: compile, run: null };
      }
      runCommand = `./main${stdinRedir}`;
    } else if (language === 'sql' || language === 'sqlite3') {
      const mainFile = files.find(f => f.name.includes('main'))?.name || files[0].name;
      const fn = mainFile.endsWith('.sql') ? mainFile : `${mainFile}.sql`;
      // SQLite execution: sqlite3 < database.db < main.sql
      runCommand = `sqlite3 db.sqlite < ${fn}`;
    } else {
      throw new Error(`Unsupported language: ${language}`);
    }

    // 3. Execute Run Command
    const runResult = await execPromise(runCommand, { cwd: tempDir, timeout: TIMEOUT_MS });

    if (runResult.killed) {
      runResult.stderr = 'Error: Execution Timed Out (Max 5 seconds). Possible infinite loop.';
    }

    return {
      compile: compileResult,
      run: runResult,
    };
  } finally {
    // 4. Cleanup
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (e) {
      console.error(`Failed to cleanup temp dir: ${tempDir}`, e);
    }
  }
}

module.exports = { executeCodeLocally };
