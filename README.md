<p align="center">
  <img src="assets/images/mark.svg" width="82" alt="Logo CINORA">
</p>
<h1 align="center">CINORA</h1>
<p align="center"><strong>Polski</strong> · <a href="README.en.md">English</a></p>
<p align="center"><strong>Twoja biblioteka filmów i seriali na Windows</strong></p>
<p align="center">0.6.6 · Wersja testowa · Windows 11 x64 · Bez instalatora</p>
<p align="center">
  <a href="#start">Uruchomienie</a> ·
  <a href="docs/screenshots/README.md">Galeria</a> ·
  <a href="START.txt">Instrukcja</a> ·
  <a href="CHANGELOG.md">Historia zmian</a>
</p>

[![Ciemna karta filmu Horyzont z okładką, obsadą, kadrami i parametrami pliku](docs/screenshots/Podglad-ciemny.png)](docs/screenshots/Podglad-ciemny.png)

CINORA zbiera filmy i seriale z różnych dysków w jednym katalogu. Możesz przeglądać okładki, wyszukać film po nazwisku aktora albo sprawdzić, na którym odcinku skończyłeś. Nagrania zostają w swoich folderach.

<a id="start"></a>
## Uruchomienie

1. Pobierz **CINORA-0.6.6-Windows-x64.zip** z [wydania testowego 0.6.6](https://github.com/DamianPPD/CINORA/releases/tag/v0.6.6). W Eksploratorze wybierz **Wyodrębnij wszystkie**.
2. W otwartym folderze uruchom **`CINORA.cmd`**. Jeśli na komputerze brakuje środowiska Electron 45.8.3, skrypt pobierze je z GitHuba i sprawdzi sumę kontrolną. Pierwsze pobranie wymaga połączenia z internetem i około 151 MiB transferu.
3. Wypróbuj przykładową kolekcję albo wybierz **Dodaj → Wybierz folder**. CINORA przeszuka również podfoldery. Przykłady wyłączysz w **Ustawienia → Ogólne**.

Do zwykłego uruchomienia nie potrzebujesz Node.js. Lokalna biblioteka działa również bez internetu po pobraniu środowiska.

> **Aktualizacja z 0.6.5**<br>
> Zapisz pełną kopię biblioteki skrótem **Ctrl+Shift+S**, zamknij program i rozpakuj nową wersję obok starej. Na tym samym koncie Windows obie wersje korzystają ze wspólnej bazy.

## Język aplikacji i opisów

W **Ustawienia → Ogólne** wybierz **Systemowy**, **Polski** lub **English**. Tryb systemowy wybiera polski dla polskiego języka Windows, a angielski dla pozostałych. Zmiana działa od razu. CINORA zapamięta ją na tym komputerze.

**Język danych z TMDB** możesz ustawić niezależnie. Przykładowo przy angielskim interfejsie wybierz **Polski**, żeby wyszukiwać polskie tytuły i pobierać opisy po polsku, jeśli są dostępne. Wybór języka nie zmienia zapisanych tytułów, notatek ani ścieżek do plików. [Zobacz ustawienia po angielsku](docs/screenshots/Settings-EN.png).

## W bibliotece

| [![Panorama kolekcji](docs/screenshots/Kolekcje.png)](docs/screenshots/Kolekcje.png) | [![Karta serialu Nord](docs/screenshots/Serial.png)](docs/screenshots/Serial.png) |
| --- | --- |
| **Kolekcje** · Ustal własną kolejność oglądania. Jeden film może mieć różne numery w kilku kolekcjach. | **Seriale** · Wybierz sezon i odcinek. Osobne paski pokazują postęp odcinka i całego serialu. |
| [![Wybór kolumn i podgląd wiersza](docs/screenshots/Kolumny.png)](docs/screenshots/Kolumny.png) | [![Statystyki biblioteki](docs/screenshots/Statystyki-ciemne.png)](docs/screenshots/Statystyki-ciemne.png) |
| **Tabela** · Wybierz gotowy zestaw kolumn albo zapamiętaj własny. Numerację biblioteki ustawisz oddzielnie. | **Statystyki** · Kliknij pasek wykresu, żeby zobaczyć pasujące tytuły. |

### Od pliku do seansu

- **Metadane.** Uzupełnij opis ręcznie lub pobierz wybrane pola i okładkę z TMDB. Własny token odczytu podasz w **Ustawienia → Metadane**. Pozostaje w pamięci do odświeżenia lub zamknięcia programu.
- **Organizacja plików.** Zbuduj nazwę z tytułów, roku i innych pól. Porównaj ścieżki przed zmianą i po niej. Zmianę nazwy pliku, zmianę nazwy folderu i przeniesienie zatwierdzasz osobno.
- **Odtwarzanie.** Wznów seans w aplikacji lub otwórz plik w domyślnym odtwarzaczu Windows. Dla AC-3, DTS i zmiany ścieżki audio możesz pobrać FFmpeg w **Ustawienia → Odtwarzacz**. Dźwięk z tego modułu jest odtwarzany w stereo.
- **Zestawienia.** Wybierz kolumny oraz zakres biblioteki, a potem wydrukuj listę lub zapisz ją jako PDF albo XLSX.

[Zobacz wszystkie widoki, w tym jasny motyw i ustawienia →](docs/screenshots/README.md)

## Dane i kopie

Baza SQLite znajduje się w profilu aplikacji. Pełna kopia `.cinora` zawiera dane katalogu, lokalne ścieżki i grafiki. **Nagrania i zewnętrzne napisy przechowuj osobno.** Przywrócenie kopii nie cofa zmian nazw ani przenoszenia plików na dysku.

| Skrót | Działanie |
| --- | --- |
| **Ctrl+Shift+S** | Pełna kopia biblioteki |
| **Ctrl+O** | Otwórz zapisaną kopię |
| **F1** | Skróty klawiszowe |

## Dla programistów

Wymagany jest Node.js 24 z npm. Polecenia wykonaj w folderze z plikiem `package.json`.

```sh
npm ci
npm start
```

| Polecenie | Zakres testów |
| --- | --- |
| `npm test` | Pliki, kopie, baza danych i organizacja nagrań |
| `npm run smoke` | Uruchomienie aplikacji, import i działanie biblioteki w Electronie |
| `npm run panels` | Ustawienia, szablony nazw, druk, eksport i seriale |
| `npm run cinema` | Karty tytułów, kolumny, zapamiętywanie ustawień i grafiki |
| `npm run languages` | Zmiana języka, zapamiętywanie wyboru i symulowane zapytania do TMDB |

Kod obsługi systemu i bazy znajduje się w [desktop](desktop/). Interfejs tworzą [index.html](index.html), [js](js/) i [css](css/). Materiały aplikacji znajdują się w [assets](assets/), a zrzuty ekranu w [docs/screenshots](docs/screenshots/).

## Autorzy i komponenty

**DamianPPD** · pomysł, projekt i rozwój<br>
**ASTRA** · programowanie i wsparcie AI

[Inter](assets/fonts/OFL.txt) · [Lucide](assets/Lucide-LICENSE.txt) · [flag-icons](assets/Flags-LICENSE.txt) · [Natural Earth i world-atlas](assets/Map-LICENSE.txt) · [MediaInfo.js](assets/MediaInfo-LICENSE.txt) · [SheetJS](assets/SheetJS-LICENSE.txt) · [FFmpeg](https://ffmpeg.org/legal.html)

This product uses the TMDB API but is not endorsed or certified by TMDB.
