import { useEffect, useState } from "react";
import styled from "styled-components";
import { theme, TitulosSecundariosStl } from "../../../theme/theme";

export default function Footer() {
    const [anoAtual, setAnoAtual] = useState(2026);

    useEffect(() => {
        setAnoAtual(new Date().getFullYear());
    }, []);

    return (
        <ConteinerFooterStl>
            <TitulosSecundariosStl className="ajustesTitlo">
                Todos os direitos reservados © {anoAtual} | By Renato França -
                SirReinato
            </TitulosSecundariosStl>
        </ConteinerFooterStl>
    );
}

const ConteinerFooterStl = styled.footer`
    width: 100%;
    height: 44px;
    display: flex;
    align-items: center;
    padding: 0 24px;
    justify-content: center;
    background: rgba(8, 26, 48, 0.92);
    border-top: 1px solid rgba(108, 164, 197, 0.14);
    box-sizing: border-box;

    @media (max-width: 768px) {
        height: auto;
        padding: 12px 24px 88px;
    }

    .ajustesTitlo {
        color: ${theme.colors.azulMaisClaro.medio};
        font-size: 0.78rem;
        font-family: ${theme.fontsFamily.paragrafos};
        letter-spacing: 0.03em;
    }
`;
