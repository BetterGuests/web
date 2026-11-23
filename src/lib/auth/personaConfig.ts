let personaEnvironmentId = '';

export function setPersonaEnvironmentId(id: string | undefined | null): void {
	personaEnvironmentId = id ?? '';
}

export function getPersonaEnvironmentId(): string {
	return personaEnvironmentId;
}
