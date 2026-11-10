const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const usersFile = path.join(__dirname, '..', 'data', 'users.json');
const roles = [
  ['1', 'asha', 'ASHA / Field Worker'],
  ['2', 'mo', 'PHC Medical Officer'],
  ['3', 'specialist', 'Cancer Specialist'],
  ['4', 'admin', 'Health Admin / GIS']
];

function ask(question) {
  const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => prompt.question(question, answer => {
    prompt.close();
    resolve(answer.trim());
  }));
}

function askPassword() {
  if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== 'function') {
    return Promise.reject(new Error('Run this command in an interactive terminal to enter the password securely.'));
  }

  return new Promise((resolve, reject) => {
    let password = '';
    const input = process.stdin;
    const cleanup = () => {
      input.removeListener('data', onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write('\n');
    };
    const onData = chunk => {
      for (const character of chunk.toString('utf8')) {
        if (character === '\u0003') {
          cleanup();
          reject(new Error('Account creation cancelled.'));
          return;
        }
        if (character === '\r' || character === '\n') {
          cleanup();
          resolve(password);
          return;
        }
        if (character === '\u007f' || character === '\b') {
          password = password.slice(0, -1);
          process.stdout.write('\b \b');
        } else if (character >= ' ') {
          password += character;
          process.stdout.write('*');
        }
      }
    };

    process.stdout.write('Password (minimum 12 characters): ');
    input.setRawMode(true);
    input.resume();
    input.on('data', onData);
  });
}

async function main() {
  const email = (await ask('Staff email: ')).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new Error('Enter a valid email address.');
  }

  const name = await ask('Staff name: ');
  if (!name || name.length > 100) throw new Error('Enter a name of 1 to 100 characters.');

  process.stdout.write('\nRoles:\n');
  roles.forEach(([number, , label]) => process.stdout.write(`  ${number}. ${label}\n`));
  const roleChoice = await ask('Select role (1-4): ');
  const role = roles.find(([number]) => number === roleChoice);
  if (!role) throw new Error('Select one of the listed roles.');

  const password = await askPassword();
  if (password.length < 12 || password.length > 128) {
    throw new Error('Password must be between 12 and 128 characters.');
  }

  let users = [];
  try {
    users = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
    if (!Array.isArray(users)) throw new Error('The account file must contain a JSON array.');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  if (users.some(user => user.email === email)) {
    throw new Error('An account with that email already exists.');
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
  users.push({ email, name, role: role[1], salt, passwordHash });
  fs.mkdirSync(path.dirname(usersFile), { recursive: true });
  fs.writeFileSync(usersFile, `${JSON.stringify(users, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
  process.stdout.write(`Created ${role[2]} account for ${email}.\n`);
}

main().catch(error => {
  console.error(`Account creation failed: ${error.message}`);
  process.exitCode = 1;
});
