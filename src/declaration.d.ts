// This file helps TypeScript understand modules loaded from CDNs via the importmap.
declare module 'recharts';

declare module 'signature_pad' {
  // This interface defines the instance type.
  // It can have the same name as the const because types and values are in separate declaration spaces.
  interface SignaturePad {
    clear(): void;
    isEmpty(): boolean;
    toDataURL(type?: string, quality?: number): string;
    fromData(data: any): void;
    toData(): any;
    off(): void;
    on(): void;
  }

  // This interface defines the constructor type.
  interface SignaturePadConstructor {
    new (canvas: HTMLCanvasElement, options?: any): SignaturePad;
  }

  // This declares the value (the constructor function itself).
  const SignaturePad: SignaturePadConstructor;
  
  // This makes the value the default export of the module.
  export default SignaturePad;
}
