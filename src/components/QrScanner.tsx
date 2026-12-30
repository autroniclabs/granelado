"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserQRCodeReader, type IScannerControls } from "@zxing/browser";
import { buttonClasses } from "@/components/ui/classes";

/**
 * Lê o QR da etiqueta com a câmera do celular (precisa de https; localhost também vale).
 * O QR traz só o código numérico do grupo (R19). Se a leitura falhar, dá para digitar o código.
 */
export default function QrScanner({ onCode }: { onCode: (code: number) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const controlsRef = useRef<IScannerControls | null>(null);
  const [ligada, setLigada] = useState(false);
  const [aviso, setAviso] = useState("");
  const [digitado, setDigitado] = useState("");

  function desligar() {
    controlsRef.current?.stop();
    controlsRef.current = null;
    setLigada(false);
  }

  async function ligar() {
    setAviso("");
    if (!videoRef.current) return;
    try {
      const leitor = new BrowserQRCodeReader();
      setLigada(true);
      controlsRef.current = await leitor.decodeFromConstraints(
        { video: { facingMode: "environment" } },
        videoRef.current,
        (resultado) => {
          if (!resultado) return;
          const codigo = Number(resultado.getText().trim());
          if (Number.isInteger(codigo) && codigo > 0) {
            desligar();
            onCode(codigo);
          }
        },
      );
    } catch {
      setLigada(false);
      setAviso("Não foi possível abrir a câmera. Permita o acesso à câmera ou digite o código abaixo.");
    }
  }

  // desliga a câmera ao sair da tela
  useEffect(() => () => controlsRef.current?.stop(), []);

  function usarDigitado(e: React.FormEvent) {
    e.preventDefault();
    const codigo = Number(digitado.trim());
    if (Number.isInteger(codigo) && codigo > 0) {
      desligar();
      onCode(codigo);
    } else {
      setAviso("Digite só o número da etiqueta.");
    }
  }

  return (
    <div>
      <video ref={videoRef} className="mb-3 rounded-xl" style={{ width: "100%", maxWidth: 360, display: ligada ? "block" : "none" }} muted playsInline />
      {!ligada ? (
        <button type="button" onClick={ligar} className={buttonClasses({ tamanho: "lg", cheio: true }) + " mb-4"}>Ler etiqueta com a câmera</button>
      ) : (
        <button type="button" onClick={desligar} className={buttonClasses({ variante: "contorno", cheio: true }) + " mb-4"}>Desligar câmera</button>
      )}
      {aviso && <p role="alert" style={{ color: "#b00020" }}>{aviso}</p>}
      <form onSubmit={usarDigitado}>
        <label>
          Ou digite o código da etiqueta
          <input inputMode="numeric" value={digitado} onChange={(e) => setDigitado(e.target.value)} />
        </label>
        <button type="submit" className={buttonClasses({ variante: "escuro", tamanho: "lg" })}>Usar código</button>
      </form>
    </div>
  );
}
