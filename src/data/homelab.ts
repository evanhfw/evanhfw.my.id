export interface HomelabNode {
  name: string;
  kind: string;
  role: string;
  stack: string[];
}

export interface CoreService {
  name: string;
  detail: string;
}

export const homelabIntro = "";
export const homelabNodes: HomelabNode[] = [];
export const homelabServices: CoreService[] = [];
