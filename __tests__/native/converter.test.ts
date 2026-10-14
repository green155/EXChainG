import { DEFAULT_TARGETS, useConverter } from '../../src/store/converter';

const reset = () => useConverter.setState({ base: 'USD', targets: [...DEFAULT_TARGETS] });

beforeEach(reset);

describe('converter store', () => {
  it('starts on USD with a spread of targets', () => {
    const { base, targets } = useConverter.getState();
    expect(base).toBe('USD');
    expect(targets).toContain('EUR');
    expect(targets).toContain('BTC');
    expect(targets).toContain('XAU');
  });

  it('swaps the outgoing base into the slot of the currency promoted', () => {
    // Converting USD -> [EUR, GBP, ...]; tapping EUR should convert from EUR
    // and leave USD where EUR was, keeping the list the same length.
    const before = useConverter.getState().targets;
    const index = before.indexOf('EUR');

    useConverter.getState().setBase('EUR');

    const { base, targets } = useConverter.getState();
    expect(base).toBe('EUR');
    expect(targets[index]).toBe('USD');
    expect(targets).toHaveLength(before.length);
    expect(targets).not.toContain('EUR');
  });

  it('is its own inverse — tapping back restores the original list', () => {
    const before = [...useConverter.getState().targets];
    useConverter.getState().setBase('EUR');
    useConverter.getState().setBase('USD');

    expect(useConverter.getState().base).toBe('USD');
    expect(useConverter.getState().targets).toEqual(before);
  });

  it('keeps the list intact when promoting a currency that was not a target', () => {
    const before = [...useConverter.getState().targets];
    useConverter.getState().setBase('CHF');

    expect(useConverter.getState().base).toBe('CHF');
    expect(useConverter.getState().targets).toEqual(before);
  });

  it('ignores a no-op base change', () => {
    const before = useConverter.getState().targets;
    useConverter.getState().setBase('USD');
    expect(useConverter.getState().targets).toBe(before);
  });

  it('never lets the base appear in its own target list', () => {
    useConverter.getState().addTarget('USD');
    expect(useConverter.getState().targets).not.toContain('USD');

    useConverter.getState().setBase('EUR');
    expect(useConverter.getState().targets).not.toContain('EUR');
  });

  it('adds and removes targets without duplicating', () => {
    useConverter.getState().addTarget('CHF');
    useConverter.getState().addTarget('CHF');
    expect(useConverter.getState().targets.filter((t) => t === 'CHF')).toHaveLength(1);

    useConverter.getState().removeTarget('CHF');
    expect(useConverter.getState().targets).not.toContain('CHF');
  });

  it('supports mixing asset classes as targets', () => {
    useConverter.getState().addTarget('XAG');
    useConverter.getState().addTarget('ETH');
    const { targets } = useConverter.getState();
    expect(targets).toEqual(expect.arrayContaining(['XAG', 'ETH', 'XAU', 'BTC', 'EUR']));
  });
});
