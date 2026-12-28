import { useStore } from '../store';
import { gallery } from '../platform/widget';
import { AutoSheet } from './auto';
import { DaySheet, FirstSheet, LengthSheet, MoodSheet } from './day';
import { ArticleSheet } from './guide';
import { JournalSheet } from './journal';
import { ListSheet, MedSheet, MedsSheet, PartsSheet, TrackerSheet, TrackersSheet } from './lists';
import { PhaseSheet } from './phase';
import { CheckupsSheet, DangersSheet, PregnancyEndSheet, PregnancySheet, TodosSheet, WeekSheet } from './pregnancy';
import { AboutSheet, BackupSheet, DoctorSheet, EraseSheet, LockSheet, PinSheet, RestoreSheet } from './privacy';
import { RemindersSheet } from './reminders';

/** Açık pencere; bir anda yalnız biri açıktır. */
export function Sheets() {
  const sheet = useStore((s) => s.sheet);
  if (!sheet) return null;
  const { back } = sheet;
  switch (sheet.kind) {
    case 'day': return <DaySheet key={`g${sheet.n}`} n={sheet.n} back={back} />;
    case 'mood': return <MoodSheet key={`d${sheet.n}`} n={sheet.n} back={back} />;
    case 'first': return <FirstSheet key="ilk" />;
    case 'length': return <LengthSheet key="sure" />;
    case 'phase': return <PhaseSheet key="evre" />;
    case 'article': return <ArticleSheet key={`y${sheet.id}`} id={sheet.id} back={back} />;
    case 'journal': return <JournalSheet key="gunluk" q={sheet.q} back={back} />;
    case 'week': return <WeekSheet key="hafta" w={sheet.w} />;
    case 'checkups': return <CheckupsSheet key={`k${sheet.n ?? ''}`} n={sheet.n} back={back} />;
    case 'dangers': return <DangersSheet key="ara" />;
    case 'todos': return <TodosSheet key="liste" />;
    case 'pregnancy': return <PregnancySheet key="hamilelik" back={back} />;
    case 'pregnancyEnd': return <PregnancyEndSheet key="son" back={back} />;
    case 'list': return <ListSheet key={sheet.list} list={sheet.list} back={back} />;
    case 'parts': return <PartsSheet key={sheet.of} of={sheet.of} back={back} />;
    case 'meds': return <MedsSheet key="ilaclar" back={back} />;
    case 'med': return <MedSheet key={`i${sheet.id ?? ''}`} id={sheet.id} back={back} />;
    case 'trackers': return <TrackersSheet key="takipler" back={back} />;
    case 'tracker': return <TrackerSheet key={`t${sheet.id ?? ''}`} id={sheet.id} back={back} />;
    case 'reminders': return <RemindersSheet key="hatirlat" back={back} />;
    case 'lock': return <LockSheet key="kilit" back={back} />;
    case 'pin': return <PinSheet key={sheet.step} step={sheet.step} back={back} />;
    case 'auto': return <AutoSheet key="oto" back={back} />;
    case 'backup': return <BackupSheet key="yedek" back={back} />;
    case 'restore': return <RestoreSheet key="yukle" back={back} />;
    case 'erase': return <EraseSheet key="sil" back={back} />;
    case 'doctor': return <DoctorSheet key="doktor" />;
    case 'about': return <AboutSheet key="hakkinda" back={back} />;
    case 'widgets': {
      const Gallery = gallery();
      return Gallery ? <Gallery key="widget" /> : null;
    }
  }
}
