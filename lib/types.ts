export type Session = 'NY_AM' | 'NY_PM' | 'LONDON' | 'ASIA';
export type SequenceType = 'CONTINUATION' | 'REVERSAL' | 'ALIGNED';
export type Direction = 'LONG' | 'SHORT';
export type Bias = 'BULL' | 'BEAR';
export type EntryTF = '15m' | '5m' | '1m';
export type ExitReason = 'TP' | 'SL' | 'MANUAL' | 'TIME' | 'BE';
export type LiquidityType = 'EQH' | 'EQL' | 'PDH' | 'PDL' | 'SESSION_H' | 'SESSION_L';
export type Outcome = 'WIN' | 'LOSS' | 'BE' | 'OPEN';
export type ImageSlot = '4H' | '1H' | '30m' | '15m' | 'ENTRY' | 'RESULT' | 'EXTRA';

export const IMAGE_SLOTS: ImageSlot[] = ['4H', '1H', '30m', '15m', 'ENTRY', 'RESULT'];

export interface Trade {
  id: string;
  user_id: string;
  traded_at: string;
  session: Session;
  instrument: string;
  sequence_type: SequenceType;
  direction: Direction;
  bias_4h: Bias | null;
  entry_tf: EntryTF | null;
  entry_price: number | null;
  stop_price: number | null;
  target_price: number | null;
  exit_price: number | null;
  exit_reason: ExitReason | null;
  smt_divergence: boolean;
  smt_pair: string | null;
  killzone_hit: boolean;
  liquidity_swept: boolean;
  liquidity_type: LiquidityType | null;
  r_planned: number | null;
  r_realized: number | null;
  outcome: Outcome | null;
  confidence: number | null;
  notes: string;
  tf_4h_key_level: boolean;
  tf_4h_psp: boolean;
  tf_1h_psp: boolean;
  tf_30m_psp: boolean;
  tf_15m_psp: boolean;
  gap_continuation: boolean;
  fvg_present: boolean;
  displacement: boolean;
  new_hour_open: boolean;
  within_4h_open: boolean;
  created_at: string;
  updated_at: string;
}

export interface TradeImage {
  id: string;
  trade_id: string;
  user_id: string;
  slot: ImageSlot;
  storage_path: string;
  created_at: string;
}
