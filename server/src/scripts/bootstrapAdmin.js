import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.model.js';
import { Organization } from '../models/Organization.model.js';
import { logger } from '../utils/logger.js';

async function bootstrapAdmin() {
  const name = (process.env.BOOTSTRAP_ADMIN_NAME || 'Unifynect Admin').trim();
  const email = (process.env.BOOTSTRAP_ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD || '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('BOOTSTRAP_ADMIN_EMAIL must be set to a valid email address.');
  }
  if (password.length < 8) {
    throw new Error('BOOTSTRAP_ADMIN_PASSWORD must be at least 8 characters long.');
  }

  await connectDatabase();

  const existingByEmail = await User.findOne({ email });
  const existingAdmin = existingByEmail ? null : await User.findOne({ role: 'Admin' });

  if (existingByEmail) {
    logger.info(
      `Account already exists for ${email} (role: ${existingByEmail.role}). Leaving existing record unchanged.`
    );
  } else if (existingAdmin) {
    logger.info(
      `An Admin account already exists (${existingAdmin.email}). Skipping duplicate Admin creation.`
    );
  } else {
    const passwordHash = await bcrypt.hash(password, 12);
    const initials = name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');

    await User.create({
      code: 'USR-ADMIN',
      name,
      email,
      passwordHash,
      role: 'Admin',
      designation: 'Agency Administrator',
      avatarInitials: initials || 'UA',
      status: 'Active',
    });
    logger.info(`Created initial Admin account: ${email}`);
  }

  await Organization.findOneAndUpdate(
    { key: 'default' },
    { $setOnInsert: { key: 'default' } },
    { upsert: true, returnDocument: 'after' }
  );

  await disconnectDatabase();
}

bootstrapAdmin()
  .then(() => process.exit(0))
  .catch(async (err) => {
    logger.error('Admin bootstrap failed', { message: err.message });
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  });
