import type { ModelInfo } from '../types';

/**
 * Modos de resposta em linguagem humana (padrão Drael), mapeados de verdade
 * para o modelo e a temperatura que o backend aplica. A UI nunca mostra
 * nome de modelo nem de provedor.
 */
export type EllaModeId = 'rapido' | 'equilibrado' | 'profundo';

export interface EllaMode {
  id: EllaModeId;
  label: string;
  description: string;
  /** 'fast' usa o modelo rápido/reserva; 'primary' o principal. */
  modelRole: 'fast' | 'primary';
  temperature: number;
}

export const ELLA_MODES: EllaMode[] = [
  {
    id: 'rapido',
    label: 'Rápido',
    description: 'O padrão da Ella: respostas diretas e rápidas para o dia a dia.',
    modelRole: 'fast',
    temperature: 0.4,
  },
  {
    id: 'equilibrado',
    label: 'Equilibrado',
    description: 'Clareza, contexto e bom senso para assuntos com mais nuance.',
    modelRole: 'primary',
    temperature: 0.7,
  },
  {
    id: 'profundo',
    label: 'Profundo',
    description: 'Mais foco e precisão para problemas difíceis e decisões.',
    modelRole: 'primary',
    temperature: 0.35,
  },
];

export const DEFAULT_MODE: EllaModeId = 'rapido';

export function isEllaModeId(value: string | null | undefined): value is EllaModeId {
  return value === 'rapido' || value === 'equilibrado' || value === 'profundo';
}

export function getMode(id: EllaModeId): EllaMode {
  return ELLA_MODES.find((m) => m.id === id) || ELLA_MODES[0];
}

/** Resolve o ID interno do modelo para o modo, a partir da lista do servidor. */
export function modelIdForMode(mode: EllaMode, models: ModelInfo[]): string {
  if (models.length === 0) return '';
  const primary = models.find((m) => m.is_default) || models[0];
  const fast = models.find((m) => !m.is_default) || primary;
  return mode.modelRole === 'fast' ? fast.id : primary.id;
}

/** Infere o modo a partir das configurações salvas (modelo padrão + temperatura). */
export function modeFromSettings(
  defaultModel: string,
  temperature: number,
  models: ModelInfo[],
): EllaModeId {
  const primary = models.find((m) => m.is_default) || models[0];
  if (primary && defaultModel && defaultModel !== primary.id) return 'rapido';
  if (temperature <= 0.45) return 'profundo';
  return 'equilibrado';
}
