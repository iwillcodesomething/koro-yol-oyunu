/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** "android" ise uygulama APK içinde çalışıyor demektir. */
  readonly VITE_UYGULAMA?: string;
  /** APK'nın varsayılan olarak bağlanacağı sunucu (ör. https://koro-yol-oyunu.onrender.com). */
  readonly VITE_SUNUCU_ADRESI?: string;
}
