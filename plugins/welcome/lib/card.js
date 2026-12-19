import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import cards from './cards.cjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

export const STYLES = ['rotate', ...cards.STYLES];

/**
 * @param {{username:string, avatarURL:string, guildName:string, memberCount:number,
 *          accent?:string, logoPath?:string, style?:string}} o
 * @returns {Promise<Buffer>} PNG
 */
export function createWelcomeCard(o) {
  return cards.createWelcomeCard({
    username: o.username,
    avatar: o.avatarURL,
    groupName: o.guildName,
    memberCount: o.memberCount,
    accent: o.accent,
    logo: o.logoPath ? join(ROOT, o.logoPath) : null,
    style: o.style ?? 'rotate',
  });
}
