export interface HostsObject {
  id: string;
  host: string;
  port?: number;
  username: string;
  authMethod: "password" | "privateKey";
  password: string;
  privateKeyText: string;
  localName: string;
  saveCredentials: boolean;
}
