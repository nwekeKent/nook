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

    this.version(3)
      .stores({
        blocks: '&id,type,zIndex',
        settings: '&key',
      })
      .upgrade(async (transaction) => {
        const timestamp = Date.now();
        await transaction
          .table<Block>('blocks')
          .toCollection()
          .modify((block) => {
            block.createdAt ??= timestamp;
            block.updatedAt ??= block.createdAt;
          });
      });
  }
}

export const db = new NookDatabase();
