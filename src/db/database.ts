import Dexie, { type EntityTable } from 'dexie';

import type { Block } from '@/blocks/types';
import type { SettingRecord } from './schema';

export class NookDatabase extends Dexie {
  blocks!: EntityTable<Block, 'id'>;
  settings!: EntityTable<SettingRecord, 'key'>;

  constructor(name = 'nook') {
    super(name);

    this.version(1).stores({
      blocks: '&id,type',
      settings: '&key',
    });

    this.version(2).stores({
      blocks: '&id,type,zIndex',
      settings: '&key',
    });
  }
}

export const db = new NookDatabase();
