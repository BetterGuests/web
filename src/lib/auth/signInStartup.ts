export class SignInStartup {
	#started = false;
	#askedTooEarly = false;

	start(): void {
		this.#started = true;
	}

	cannotAnswerYet(): boolean {
		if (this.#started) return false;
		this.#askedTooEarly = true;
		return true;
	}

	takeAskedTooEarly(): boolean {
		const asked = this.#askedTooEarly;
		this.#askedTooEarly = false;
		return asked;
	}
}

export const signInStartup = new SignInStartup();
