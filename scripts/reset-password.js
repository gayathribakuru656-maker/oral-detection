const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const usersFile = path.join(__dirname, '..', 'data', 'users.json');

function ask(question) {
  const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => prompt.question(question, answer => {
    prompt.close();
    resolve(answer.trim());
  }));
}

function askPassword(label) {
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
          reject(new Error('Password reset cancelled.'));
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

    process.stdout.write(`${label}: `);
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

  let users;
  try {
    users = JSON.parse(fs.readFileSync(usersFile, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') throw new Error('No staff accounts are configured.');
    throw error;
  }
  if (!Array.isArray(users)) throw new Error('The account file must contain a JSON array.');

  const user = users.find(account => account && account.email === email);
  if (!user) throw new Error('No account exists for that email address.');

  const password = await askPassword('New password (minimum 12 characters)');
  if (password.length < 12 || password.length > 128) {
    throw new Error('Password must be between 12 and 128 characters.');
  }
  const confirmation = await askPassword('Confirm new password');
  if (password !== confirmation) throw new Error('The passwords do not match.');

  const salt = crypto.randomBytes(16).toString('hex');
  user.salt = salt;
  user.passwordHash = crypto.scryptSync(password, salt, 64).toString('hex');
  fs.writeFileSync(usersFile, `${JSON.stringify(users, null, 2)}\n`, { encoding: 'utf8', mode: 0o600 });
  process.stdout.write(`Password reset for ${email}. Sign in using the account's existing role.\n`);
}

main().catch(error => {
  console.error(`Password reset failed: ${error.message}`);
  process.exitCode = 1;
});
