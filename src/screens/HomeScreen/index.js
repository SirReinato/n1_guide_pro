import Banner from "../../components/patterns/Banner";
import ComoFunciona from "../../components/patterns/ComoFunciona";
import styled from "styled-components";
import { MessageSquare } from "react-feather";
import { theme } from "../../theme/theme";

export default function HomeScreen() {
    function abrirContribuicao() {
        window.dispatchEvent(new CustomEvent("n1:abrir-contribuicao"));
    }

    return (
        <HomeWrapperStl>
            <Banner />

            <MainConteinerStl>
                <ComoFunciona />
                <BotaoContribuicaoStl type="button" onClick={abrirContribuicao}>
                    <MessageSquare size={15} />
                    Deixar sugestão ou recado
                </BotaoContribuicaoStl>
            </MainConteinerStl>
        </HomeWrapperStl>
    );
}

const HomeWrapperStl = styled.div`
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 24px;
`;

const MainConteinerStl = styled.div`
    width: 100%;
    display: flex;
    align-items: center;
    flex-direction: column;
    gap: 16px;
`;

const BotaoContribuicaoStl = styled.button`
    display: inline-flex;
    align-items: center;
    gap: 8px;
    background: transparent;
    color: ${theme.colors.azulMaisClaro.claro};
    border: 1px solid ${theme.colors.azul.claro};
    border-radius: 8px;
    padding: 8px 14px;
    font-family: ${theme.fontsFamily.paragrafos};
    font-size: 0.88rem;
    cursor: pointer;
    transition: all 0.2s ease;

    &:hover {
        background: ${theme.colors.azul.medio};
        color: ${theme.colors.clara.claro};
        border-color: ${theme.colors.azulMaisClaro.escuro};
    }
`;
