/**
 * Dados que ficam disponíveis offline:
 * - Cartão de emergência (tipo sanguíneo, alergias, medicamentos, contato)
 * - Lista de documentos (metadados)
 * - Últimos documentos visualizados
 * - Perfil do usuário e categorias
 *
 * Upload de novos documentos: enfileirado, sync quando online.
 */

export const OFFLINE_SYNC_CONFIG = {
  backgroundSync: {
    queueName: 'phr-pending-uploads',
    maxRetentionTimeMinutes: 24 * 60,
  },
  periodicSync: {
    tag: 'phr-data-sync',
    minIntervalMs: 12 * 60 * 60 * 1000,
  },
} as const;
