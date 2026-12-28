import {
  assertNilCommand,
  type NilCommand,
  type NilVerb,
} from './NemosyneInteractionLanguage.ts';

export type NilCommandHandler = (command: NilCommand) => void | Promise<void>;

export class UnhandledNilCommandError extends Error {
  readonly verb: NilVerb;

  constructor(verb: NilVerb) {
    super(`No NIL handler registered for ${verb}`);
    this.name = 'UnhandledNilCommandError';
    this.verb = verb;
  }
}

export class NilSequenceError extends Error {
  readonly investigationId: string;
  readonly expected: number;
  readonly actual: number;

  constructor(investigationId: string, expected: number, actual: number) {
    super(
      `Out-of-order NIL command for ${investigationId}: expected sequence ${expected}, received ${actual}`,
    );
    this.name = 'NilSequenceError';
    this.investigationId = investigationId;
    this.expected = expected;
    this.actual = actual;
  }
}

/**
 * Modality-independent execution boundary for NIL.
 *
 * Perception layers may create commands, but only semantic handlers registered
 * here perform domain operations. Device events, hand poses, controller buttons,
 * and pointer state never enter this executor contract.
 */
export class NilExecutor {
  private readonly handlers = new Map<NilVerb, NilCommandHandler>();
  private readonly acceptedObservers = new Map<NilVerb, (command: NilCommand) => void>();
  private readonly nextSequenceByInvestigation = new Map<string, number>();
  private readonly inFlight = new Set<string>();

  private assertIdle(investigationId: string): void {
    if (this.inFlight.has(investigationId)) {
      throw new Error(`NIL command already in progress for ${investigationId}`);
    }
  }

  register(verb: NilVerb, handler: NilCommandHandler, onAccepted?: (command: NilCommand) => void): () => void {
    if (this.handlers.has(verb)) {
      throw new Error(`NIL handler already registered for ${verb}`);
    }
    this.handlers.set(verb, handler);
    if (onAccepted) this.acceptedObservers.set(verb, onAccepted);
    return () => {
      if (this.handlers.get(verb) === handler) {
        this.handlers.delete(verb);
        this.acceptedObservers.delete(verb);
      }
    };
  }

  expectedSequence(investigationId: string): number {
    return this.nextSequenceByInvestigation.get(investigationId) ?? 0;
  }

  resetInvestigation(investigationId: string, nextSequence = 0): void {
    if (!Number.isSafeInteger(nextSequence) || nextSequence < 0) {
      throw new Error('nextSequence must be a non-negative safe integer');
    }
    this.assertIdle(investigationId);
    this.nextSequenceByInvestigation.set(investigationId, nextSequence);
  }

  async execute(command: NilCommand): Promise<void> {
    assertNilCommand(command);

    const { investigationId } = command;
    this.assertIdle(investigationId);
    const expected = this.expectedSequence(investigationId);
    if (command.sequence !== expected) {
      throw new NilSequenceError(investigationId, expected, command.sequence);
    }

    const handler = this.handlers.get(command.verb);
    if (!handler) throw new UnhandledNilCommandError(command.verb);
    const observer = this.acceptedObservers.get(command.verb);

    // Even a synchronous handler yields at await. Keep a second command from
    // changing the same investigation before the first observer sees it.
    this.inFlight.add(investigationId);
    try {
      await handler(command);
      this.nextSequenceByInvestigation.set(investigationId, expected + 1);
      // Observer failure cannot undo acceptance or make a command replayable.
      try {
        observer?.(command);
      } catch (error) {
        console.error('NIL accepted-command observer failed', error);
      }
    } finally {
      this.inFlight.delete(investigationId);
    }
  }

  async replay(commands: readonly NilCommand[]): Promise<void> {
    for (const command of commands) await this.execute(command);
  }
}
