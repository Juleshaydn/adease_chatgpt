// Quick script to create a test user with the Graph API Explorer token
const fs = require('fs');
const crypto = require('crypto-js');

const dbPath = './data/adease.json';
const db = JSON.parse(fs.readFileSync(dbPath, 'utf8'));

const encryptionKey = '12345678901234567890123456789012';
const accessToken = 'EAALiuVzZBFEcBPjsWgAQKS5jMR8S2ZBbWcot2oJzWT8WWj3U3FkOQMmbIXb4vIhOcDd2E4HZA6scZBp55I4pU7HSk9MroIpmDWB07ehAF1Xt5IZBaRj421DaRcZBQDLf5IcFBhaKsK17fYbMLopHpXGRTNW4mRDQOk9EIlKqsAZBeJrppQzZAZCUZClogZBqAutBH3wIYpxEdyDwZCHjgntDcZApH6ZBhfpfNZCyjYJdMO1';

const encryptedToken = crypto.AES.encrypt(accessToken, encryptionKey).toString();

const testUser = {
  id: 'test-user-' + Date.now(),
  facebookUserId: '311468628004934',
  email: 'test@adease.com',
  name: 'Jules Skinner',
  accessToken: encryptedToken,
  tokenExpiry: Date.now() + (60 * 24 * 60 * 60 * 1000), // 60 days
  createdAt: Date.now(),
  updatedAt: Date.now()
};

db.users.push(testUser);
fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

console.log('Test user created!');
console.log('User ID:', testUser.id);
console.log('Facebook User ID:', testUser.facebookUserId);
console.log('Name:', testUser.name);

