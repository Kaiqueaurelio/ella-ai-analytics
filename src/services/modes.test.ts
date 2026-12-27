import { describe, expect, it } from 'vitest';
import { DEFAULT_MODE, ELLA_MODES, getMode, isEllaModeId, modeFromSettings, modelIdForMode } from './modes';
import { DEFAULT_MODELS } from './api';

describe('modos da Ella', () => {
  it('tem três modos em linguagem humana, sem nome de modelo/provedor', () => {
    expect(ELLA_MODES.map((m) => m.label)).toEqual(['Rápido', 'Equilibrado', 'Profundo']);
    for (const mode of ELLA_MODES) {
      expect(`${mode.label} ${mode.description}`).not.toMatch(/nvidia|glm|nemotron/i);
    }
  });

  it('mapeia Rápido para o modelo rápido e os demais para o principal', () => {
    expect(modelIdForMode(getMode('rapido'), DEFAULT_MODELS)).toBe(DEFAULT_MODELS[1].id);
    expect(modelIdForMode(getMode('equilibrado'), DEFAULT_MODELS)).toBe(DEFAULT_MODELS[0].id);
    expect(modelIdForMode(getMode('profundo'), DEFAULT_MODELS)).toBe(DEFAULT_MODELS[0].id);
  });

  it('Profundo é mais preciso (temperatura menor) que Equilibrado', () => {
    expect(getMode('profundo').temperature).toBeLessThan(getMode('equilibrado').temperature);
  });

  it('infere o modo das configurações salvas', () => {
    expect(modeFromSettings(DEFAULT_MODELS[1].id, 0.4, DEFAULT_MODELS)).toBe('rapido');
    expect(modeFromSettings(DEFAULT_MODELS[0].id, 0.35, DEFAULT_MODELS)).toBe('profundo');
    expect(modeFromSettings(DEFAULT_MODELS[0].id, 0.7, DEFAULT_MODELS)).toBe('equilibrado');
  });

  it('padrão de novo usuário é o Rápido', () => {
    expect(DEFAULT_MODE).toBe('rapido');
    expect(getMode(DEFAULT_MODE).modelRole).toBe('fast');
  });

  it('valida IDs de modo', () => {
    expect(isEllaModeId('profundo')).toBe(true);
    expect(isEllaModeId('turbo')).toBe(false);
    expect(isEllaModeId(null)).toBe(false);
  });
});
