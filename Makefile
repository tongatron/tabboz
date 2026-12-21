novantotto_home = novantotto
# Emscripten recenti: non definiscono più EMSCRIPTEN (solo __EMSCRIPTEN__) e trattano come errori
# alcune costruzioni del codice C del 1998.
CFLAGS ?= -DEMSCRIPTEN -Wno-error=implicit-function-declaration -Wno-error=int-conversion \
	-Wno-error=incompatible-pointer-types -Wno-error=incompatible-function-pointer-types -Wno-error=return-type
sources = disco.c \
		  pacchetto.c \
		  eventi.c \
		  lavoro.c \
		  proteggi.c \
		  readkey.c \
		  scooter.c \
		  scuola.c \
		  tabimg.c \
		  telefono.c \
		  tempo.c \
		  tipa.c \
		  vestiti.c \
		  zarrosim.c \
		  $(novantotto_home)/*.c

# Non dipende da copy: copy sovrascriverebbe resources/js e resources/css, modificati per il telefono.
.PHONY: build
build: $(novantotto_home)
	emcc $(sources) -o zarrosim.js \
		$(CFLAGS) \
		-I $(novantotto_home) \
		-s ASYNCIFY \
		-s GLOBAL_BASE=66536 \
		-s ASSERTIONS=2 \
		-s SAFE_HEAP=1 \
		-s STACK_OVERFLOW_CHECK=2 \
		-s 'ASYNCIFY_IMPORTS=["emscripten_asm_const_int"]' \
		-s 'EXPORTED_RUNTIME_METHODS=["ccall", "setValue"]' \
		-s 'EXPORTED_FUNCTIONS=["_main", "_GetDlgItem", "_PostMessage", "_PrintMessages", "_AllocateControl", "_GetTickCount", "_WinMainStartup"]'

.PHONY: format
format:
	clang-format -i *.h *.c

# Versione di Novantotto usata dal motore, più la correzione della tabella delle finestre
# (novantotto-handle.patch: i controlli delle finestre chiuse non venivano liberati).
novantotto_commit = 12176b4d630bfb2d7426ff8b5ddf81bbc875e550

$(novantotto_home):
	@git clone https://github.com/andreax79/novantotto.git $(novantotto_home)
	@git -C $(novantotto_home) checkout -q $(novantotto_commit)
	@git -C $(novantotto_home) apply ../novantotto-handle.patch

.PHONY: export
export: copy
	RESOURCES_DIR="./resources" $(novantotto_home)/utils/export.sh *.RES

.PHONY: rc
rc: copy
	RESOURCES_DIR="./resources/" $(novantotto_home)/utils/rc.sh resources/dialogs/dialogs.rc
	RESOURCES_DIR="./resources/" $(novantotto_home)/utils/index_gen.sh

.PHONY: copy
copy: $(novantotto_home)
	@mkdir -p resources/bitmaps/novantotto
	@cp -r $(novantotto_home)/bitmaps/* resources/bitmaps/novantotto
	@mkdir -p resources/icons/novantotto
	@cp -r $(novantotto_home)/icons/* resources/icons/novantotto
	@mkdir -p resources/css
	@cp -r $(novantotto_home)/css/* resources/css
	@mkdir -p resources/js
	@cp -r $(novantotto_home)/js/* resources/js
