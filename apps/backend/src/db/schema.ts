import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const matches = sqliteTable('matches', {
  id:         text('id').primaryKey(),
  whiteModel: text('white_model').notNull(),
  blackModel: text('black_model').notNull(),
  winner:     text('winner'),
  status:     text('status').notNull(),
  endedAt:    integer('ended_at').notNull(),
  createdAt:  integer('created_at').notNull(),
});
