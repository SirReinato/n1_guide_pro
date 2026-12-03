import { useEffect, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { MessageSquare, Send, X } from "react-feather";
import { theme } from "../../../theme/theme";
import { enviarEventoTelemetria } from "../../../lib/clientTelemetry";

const SESSION_FLAG = "n1_contribuicao_exibida";
const AUTO_OPEN_DELAY_MS = 120000;
const CLOSE_AFTER_SUBMIT_MS = 1800;

function marcarComoExibido() {
    try {
        window.sessionStorage.setItem(SESSION_FLAG, "true");
    } catch {
        // Ignora indisponibilidade de sessionStorage
    }
}

function jaFoiExibidoNaSessao() {
    try {
        return Boolean(window.sessionStorage.getItem(SESSION_FLAG));
    } catch {
        return false;
    }
}

export default function CartaoContribuicao() {
    const [visivel, setVisivel] = useState(false);
    const [enviado, setEnviado] = useState(false);
    const [nome, setNome] = useState("");
    const [origem, setOrigem] = useState("");
    const [mensagem, setMensagem] = useState("");

    const timerAutoRef = useRef(null);
    const timerFecharRef = useRef(null);

    useEffect(() => {
        if (!jaFoiExibidoNaSessao()) {
            timerAutoRef.current = setTimeout(() => {
                if (!jaFoiExibidoNaSessao()) {
                    marcarComoExibido();
                    setVisivel(true);
                }
            }, AUTO_OPEN_DELAY_MS);
        }

        function aoAbrirManual() {
            if (timerAutoRef.current) {
                clearTimeout(timerAutoRef.current);
                timerAutoRef.current = null;
            }
            if (timerFecharRef.current) {
                clearTimeout(timerFecharRef.current);
                timerFecharRef.current = null;
            }
            setEnviado(false);
            setVisivel(true);
        }

        window.addEventListener("n1:abrir-contribuicao", aoAbrirManual);

        return () => {
            if (timerAutoRef.current) clearTimeout(timerAutoRef.current);
            if (timerFecharRef.current) clearTimeout(timerFecharRef.current);
            window.removeEventListener("n1:abrir-contribuicao", aoAbrirManual);
        };
    }, []);

    useEffect(() => {
        if (!visivel) return undefined;

        function aoPressionarTecla(e) {
            if (e.key === "Escape") {
                fechar();
            }
        }

        window.addEventListener("keydown", aoPressionarTecla);
        return () => window.removeEventListener("keydown", aoPressionarTecla);
    }, [visivel]);

    function fechar() {
        marcarComoExibido();
        setVisivel(false);
        setEnviado(false);
    }

    function enviar(e) {
        e.preventDefault();
        const nomeLimpo = nome.trim();
        const origemLimpa = origem.trim();
        const msgLimpa = mensagem.trim();

        if (!nomeLimpo && !origemLimpa && !msgLimpa) return;

        enviarEventoTelemetria("feedback", {
            nome: nomeLimpo,
            origem: origemLimpa,
            mensagem: msgLimpa,
        });

        marcarComoExibido();
        setEnviado(true);
        setNome("");
        setOrigem("");
        setMensagem("");

        timerFecharRef.current = setTimeout(() => {
            setVisivel(false);
            setEnviado(false);
        }, CLOSE_AFTER_SUBMIT_MS);
    }

    if (!visivel) return null;

    const temConteudo = Boolean(nome.trim() || origem.trim() || mensagem.trim());

    return (
        <CartaoContainerStl role="dialog" aria-label="Cartão de contribuição">
            <BotaoFecharStl type="button" onClick={fechar} aria-label="Fechar cartão">
                <X size={16} />
            </BotaoFecharStl>

            <CartaoHeaderStl>
                <IconeCaixaStl>
                    <MessageSquare size={16} />
                </IconeCaixaStl>
                <CartaoTituloStl>Deixe sua contribuição</CartaoTituloStl>
            </CartaoHeaderStl>

            {enviado ? (
                <ConfirmacaoTextoStl>Obrigado pela contribuição!</ConfirmacaoTextoStl>
            ) : (
                <FormularioStl onSubmit={enviar}>
                    <CartaoSubtituloStl>
                        Se quiser, deixe um recado, sugestão de melhoria ou conte onde encontrou o site.
                    </CartaoSubtituloStl>

                    <CampoInputStl
                        type="text"
                        placeholder="Seu nome (opcional)"
                        maxLength={80}
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                    />
                    <CampoInputStl
                        type="text"
                        placeholder="Onde encontrou o site? (opcional)"
                        maxLength={100}
                        value={origem}
                        onChange={(e) => setOrigem(e.target.value)}
                    />
                    <CampoTextareaStl
                        placeholder="Deixe sua sugestão, recado ou melhoria"
                        maxLength={500}
                        rows={3}
                        value={mensagem}
                        onChange={(e) => setMensagem(e.target.value)}
                    />

                    <AcoesRowStl>
                        <BotaoDispensarStl type="button" onClick={fechar}>
                            Agora não
                        </BotaoDispensarStl>
                        <BotaoEnviarStl type="submit" disabled={!temConteudo}>
                            <Send size={13} />
                            Enviar
                        </BotaoEnviarStl>
                    </AcoesRowStl>
                </FormularioStl>
            )}
        </CartaoContainerStl>
    );
}

const deslizarEntrada = keyframes`
    from {
        opacity: 0;
        transform: translateY(-10px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
`;

const CartaoContainerStl = styled.aside`
    position: fixed;
    top: 84px;
    right: 20px;
    width: 320px;
    max-width: calc(100vw - 32px);
    background: ${theme.colors.azul.escuro};
    border: 1px solid ${theme.colors.azulMaisClaro.escuro};
    border-radius: 12px;
    padding: 16px;
    box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
    z-index: 950;
    animation: ${deslizarEntrada} 0.25s ease-out;
    font-family: ${theme.fontsFamily.paragrafos};

    @media (max-width: 480px) {
        top: 12px;
        left: 12px;
        right: 12px;
        width: auto;
        max-width: none;
    }
`;

const BotaoFecharStl = styled.button`
    position: absolute;
    top: 10px;
    right: 10px;
    background: transparent;
    border: none;
    color: ${theme.colors.azulMaisClaro.claro};
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;

    &:hover {
        background: ${theme.colors.azul.medio};
        color: ${theme.colors.clara.claro};
    }
`;

const CartaoHeaderStl = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
    padding-right: 24px;
`;

const IconeCaixaStl = styled.span`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: ${theme.colors.azul.medio};
    color: ${theme.colors.azulMaisClaro.claro};
    flex-shrink: 0;
`;

const CartaoTituloStl = styled.h3`
    margin: 0;
    font-family: ${theme.fontsFamily.titulos};
    font-size: 0.95rem;
    font-weight: 400;
    color: ${theme.colors.clara.claro};
`;

const CartaoSubtituloStl = styled.p`
    margin: 0;
    font-size: 0.82rem;
    line-height: 1.4;
    color: ${theme.colors.azulMaisClaro.muitoClaro};
`;

const FormularioStl = styled.form`
    display: flex;
    flex-direction: column;
    gap: 8px;
`;

const CampoInputStl = styled.input`
    width: 100%;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid ${theme.colors.azul.claro};
    background: ${theme.colors.azul.medio};
    color: ${theme.colors.clara.claro};
    font-family: ${theme.fontsFamily.paragrafos};
    font-size: 0.85rem;
    outline: none;

    &::placeholder {
        color: ${theme.colors.azulMaisClaro.claro};
    }

    &:focus {
        border-color: ${theme.colors.azulMaisClaro.escuro};
    }
`;

const CampoTextareaStl = styled.textarea`
    width: 100%;
    padding: 8px 10px;
    border-radius: 8px;
    border: 1px solid ${theme.colors.azul.claro};
    background: ${theme.colors.azul.medio};
    color: ${theme.colors.clara.claro};
    font-family: ${theme.fontsFamily.paragrafos};
    font-size: 0.85rem;
    resize: vertical;
    outline: none;

    &::placeholder {
        color: ${theme.colors.azulMaisClaro.claro};
    }

    &:focus {
        border-color: ${theme.colors.azulMaisClaro.escuro};
    }
`;

const AcoesRowStl = styled.div`
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 4px;
`;

const BotaoDispensarStl = styled.button`
    background: transparent;
    border: none;
    color: ${theme.colors.azulMaisClaro.claro};
    font-size: 0.82rem;
    cursor: pointer;
    padding: 6px 10px;
    border-radius: 6px;

    &:hover {
        color: ${theme.colors.clara.claro};
        background: ${theme.colors.azul.medio};
    }
`;

const BotaoEnviarStl = styled.button`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: ${theme.colors.azulMaisClaro.escuro};
    color: #ffffff;
    border: none;
    border-radius: 6px;
    padding: 7px 12px;
    font-size: 0.82rem;
    cursor: pointer;
    transition: opacity 0.2s ease;

    &:disabled {
        opacity: 0.45;
        cursor: not-allowed;
    }

    &:not(:disabled):hover {
        opacity: 0.9;
    }
`;

const ConfirmacaoTextoStl = styled.p`
    margin: 8px 0 4px;
    font-size: 0.9rem;
    color: ${theme.colors.azulMaisClaro.muitoClaro};
`;
