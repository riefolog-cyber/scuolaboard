// Ratchet sui colori "bianchi fissi" (`rgba(255,255,255,…)`) nei componenti
// principali.
//
// PERCHÉ: la migrazione ai token `--sb-*` è intenzionalmente parziale — si migra
// dove il testo sparisce nel tema chiaro, non per uniformità. Il rischio è che
// il debito cresca in silenzio: questi colori, su una superficie chiara, sono
// testo invisibile. Il test non chiede una conversione totale: chiede solo di
// non AGGIUNGERNE.
//
// Il conteggio IGNORA GLI SPAZI (`rgba(255,255,255,` e `rgba(255, 255, 255,`):
// la prima versione contava solo la forma compatta, e bastava uno spazio per
// aggirarla senza vedere il test rosso.
//
// Quando migri qualcosa, abbassa la soglia: il numero può solo scendere, mai
// salire (AGENTS.md). Se un test dice "expected 30 to be less than or equal to
// 29", hai aggiunto un colore fisso: migralo a un token, non alzare la soglia.
import { describe, it, expect } from 'vitest';
import cardItemRaw from './CardItem.tsx?raw';
import cardDetailRaw from './CardDetail.tsx?raw';
import attachmentsSectionRaw from './carddetail/AttachmentsSection.tsx?raw';
import bachecaHeroRaw from './BachecaHero.tsx?raw';
import cardGridRaw from './CardGrid.tsx?raw';
import appLayoutRaw from './AppLayout.tsx?raw';
import headerRaw from './Header.tsx?raw';
import offlineBannerRaw from './OfflineBanner.tsx?raw';
import filterBarRaw from './FilterBar.tsx?raw';
import commentsRaw from './carddetail/CommentsSection.tsx?raw';
import partecipazioneRaw from './carddetail/PartecipazionePanel.tsx?raw';
import proposalsRaw from './ProposalsPanel.tsx?raw';
import studentiRaw from './StudentiPanel.tsx?raw';
import loginRaw from './LoginScreen.tsx?raw';
import aiPanelRaw from './carddetail/AIPanel.tsx?raw';
import domandeLibereRaw from './carddetail/DomandeLiberePanel.tsx?raw';
import cercaModalRaw from './modals/CercaModal.tsx?raw';
import privacyModalRaw from './modals/PrivacyModal.tsx?raw';
import guidaModalRaw from './modals/GuidaModal.tsx?raw';
import ammModalRaw from './modals/AmmModal.tsx?raw';
import nuovaCardModalRaw from './modals/NuovaCardModal.tsx?raw';
import classeModalRaw from './modals/ClasseModal.tsx?raw';
import profiloModalRaw from './modals/ProfiloModal.tsx?raw';
import duplicaModalRaw from './modals/DuplicaModal.tsx?raw';
import copiaAnnoModalRaw from './modals/CopiaAnnoModal.tsx?raw';
import editAmmModalRaw from './modals/EditAmmModal.tsx?raw';
import qrModalRaw from './modals/QRModal.tsx?raw';
import allegatiPanelRaw from './modals/AllegatiPanel.tsx?raw';
import opzioniSondaggioRaw from './modals/OpzioniSondaggio.tsx?raw';
import quizBuilderRaw from './modals/QuizBuilder.tsx?raw';
import printModalRaw from './modals/PrintModal.tsx?raw';
import aiQuizGenModalRaw from './modals/AiQuizGenModal.tsx?raw';
import wordCloudModalRaw from './modals/WordCloudModal.tsx?raw';
import sommarioModalRaw from './SommarioModal.tsx?raw';
import fabRaw from './FAB.tsx?raw';
import quizPanelRaw from './carddetail/QuizPanel.tsx?raw';
import allegatoHtmlPreviewRaw from './carddetail/AllegatoHtmlPreview.tsx?raw';
import lightboxModalRaw from './modals/LightboxModal.tsx?raw';
import modalShellRaw from './modals/ModalShell.tsx?raw';
import scorciatoieModalRaw from './modals/ScorciatoieModal.tsx?raw';
import analisiAIPanelRaw from './AnalisiAIPanel.tsx?raw';
import appUtilsRaw from './app-utils.tsx?raw';

var BIANCO_FISSO = /rgba\(\s*255\s*,\s*255\s*,\s*255\s*,/g;

// Tutti i componenti principali migrati interamente ai token `--sb-*`:
// il ratchet è a ZERO ovunque, così nessun colore bianco fisso può rientrare.
var SOGLIE: Record<string, number> = {
  'CardItem.tsx': 0,
  'CardDetail.tsx': 0,
  'carddetail/AttachmentsSection.tsx': 0,
  'BachecaHero.tsx': 0,
  'CardGrid.tsx': 0,
  'AppLayout.tsx': 0,
  'Header.tsx': 0,
  'OfflineBanner.tsx': 0,
  'FilterBar.tsx': 0,
  'CommentsSection.tsx': 0,
  'PartecipazionePanel.tsx': 0,
  'ProposalsPanel.tsx': 0,
  'StudentiPanel.tsx': 0,
  'LoginScreen.tsx': 0,
  'AIPanel.tsx': 0,
  'DomandeLiberePanel.tsx': 0,
  'modals/CercaModal.tsx': 0,
  'modals/PrivacyModal.tsx': 0,
  'modals/GuidaModal.tsx': 0,
  'modals/AmmModal.tsx': 0,
  'modals/NuovaCardModal.tsx': 0,
  'modals/ClasseModal.tsx': 0,
  'modals/ProfiloModal.tsx': 0,
  'modals/DuplicaModal.tsx': 0,
  'modals/CopiaAnnoModal.tsx': 0,
  'modals/EditAmmModal.tsx': 0,
  'modals/QRModal.tsx': 0,
  'modals/AllegatiPanel.tsx': 0,
  'modals/OpzioniSondaggio.tsx': 0,
  'modals/QuizBuilder.tsx': 0,
  'modals/PrintModal.tsx': 0,
  'modals/AiQuizGenModal.tsx': 0,
  'modals/WordCloudModal.tsx': 0,
  'SommarioModal.tsx': 0,
  'FAB.tsx': 0,
  'carddetail/QuizPanel.tsx': 0,
  'carddetail/AllegatoHtmlPreview.tsx': 0,
  'modals/LightboxModal.tsx': 0,
  'modals/ModalShell.tsx': 0,
  'modals/ScorciatoieModal.tsx': 0,
  'AnalisiAIPanel.tsx': 0,
  'app-utils.tsx': 0,
};

var FILE: Record<string, string> = {
  'CardItem.tsx': cardItemRaw,
  'CardDetail.tsx': cardDetailRaw,
  'carddetail/AttachmentsSection.tsx': attachmentsSectionRaw,
  'BachecaHero.tsx': bachecaHeroRaw,
  'CardGrid.tsx': cardGridRaw,
  'AppLayout.tsx': appLayoutRaw,
  'Header.tsx': headerRaw,
  'OfflineBanner.tsx': offlineBannerRaw,
  'FilterBar.tsx': filterBarRaw,
  'CommentsSection.tsx': commentsRaw,
  'PartecipazionePanel.tsx': partecipazioneRaw,
  'ProposalsPanel.tsx': proposalsRaw,
  'StudentiPanel.tsx': studentiRaw,
  'LoginScreen.tsx': loginRaw,
  'AIPanel.tsx': aiPanelRaw,
  'DomandeLiberePanel.tsx': domandeLibereRaw,
  'modals/CercaModal.tsx': cercaModalRaw,
  'modals/PrivacyModal.tsx': privacyModalRaw,
  'modals/GuidaModal.tsx': guidaModalRaw,
  'modals/AmmModal.tsx': ammModalRaw,
  'modals/NuovaCardModal.tsx': nuovaCardModalRaw,
  'modals/ClasseModal.tsx': classeModalRaw,
  'modals/ProfiloModal.tsx': profiloModalRaw,
  'modals/DuplicaModal.tsx': duplicaModalRaw,
  'modals/CopiaAnnoModal.tsx': copiaAnnoModalRaw,
  'modals/EditAmmModal.tsx': editAmmModalRaw,
  'modals/QRModal.tsx': qrModalRaw,
  'modals/AllegatiPanel.tsx': allegatiPanelRaw,
  'modals/OpzioniSondaggio.tsx': opzioniSondaggioRaw,
  'modals/QuizBuilder.tsx': quizBuilderRaw,
  'modals/PrintModal.tsx': printModalRaw,
  'modals/AiQuizGenModal.tsx': aiQuizGenModalRaw,
  'modals/WordCloudModal.tsx': wordCloudModalRaw,
  'SommarioModal.tsx': sommarioModalRaw,
  'FAB.tsx': fabRaw,
  'carddetail/QuizPanel.tsx': quizPanelRaw,
  'carddetail/AllegatoHtmlPreview.tsx': allegatoHtmlPreviewRaw,
  'modals/LightboxModal.tsx': lightboxModalRaw,
  'modals/ModalShell.tsx': modalShellRaw,
  'modals/ScorciatoieModal.tsx': scorciatoieModalRaw,
  'AnalisiAIPanel.tsx': analisiAIPanelRaw,
  'app-utils.tsx': appUtilsRaw,
};

describe('grafica · ratchet dei colori fissi', function () {
  it('la lista dei file sorvegliati non si è ristretta', function () {
    expect(Object.keys(FILE).length, 'file tolto dal ratchet').toBeGreaterThanOrEqual(8);
    expect(Object.keys(FILE)).toContain('Header.tsx');
    expect(Object.keys(FILE)).toContain('AppLayout.tsx');
  });

  it('il numero di rgba(255,255,255,…) non cresce (spazi ignorati)', function () {
    Object.keys(FILE).forEach(function (nome) {
      var n = (FILE[nome].match(BIANCO_FISSO) || []).length;
      expect(n, nome).toBeLessThanOrEqual(SOGLIE[nome]);
    });
  });

  it('la regex vede anche la forma con gli spazi (non è aggirabile)', function () {
    // Guardia sulla guardia: se qualcuno "semplifica" la regex, questo test
    // spiega perché non si può.
    expect(('rgba(255, 255, 255, .5)'.match(BIANCO_FISSO) || []).length).toBe(1);
    expect(('rgba(255,255,255,.5)'.match(BIANCO_FISSO) || []).length).toBe(1);
  });
});
