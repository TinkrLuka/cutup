// Lets the game engine play the sounds made in soundsim/src. Two classes: CutupSound is a sound source for any
// AudioStreamPlayer, CutupSoundPlayback is what the engine's sound thread asks for samples. No waiting in between.
//   start(samples a second)
//   play(kind, amount, pan, tone, length)            kinds: soundsim/src/synth.rs
//   drive(car numbers, volume, seconds, wet)         once a picture, order: CAR in soundsim/src/feed.rs
//   world(me, scrapes, sliding)                      every step of the world
//   siren(on, volume, seconds)
//   render(how many) -> left, right, left...         tests only: the samples instead of playing them
#include "../bridge/gdextension_interface.h"
#include <stdatomic.h>
#include <stdlib.h>
#include <string.h>

void *cutup_sound_new(double rate);
void cutup_sound_free(void *l);
void cutup_sound_mix(void *l, float *out, int64_t frames);
void cutup_sound_play(void *l, int64_t kind, double amount, double pan, double tone, double length);
void cutup_sound_drive(void *l, const double *car, int64_t n, double volume, double dt, double wet);
void cutup_sound_world(void *l, const double *me, int64_t n, const double *scrapes, int64_t n_scrapes, const double *sliding, int64_t n_sliding);
void cutup_sound_siren(void *l, _Bool on, double volume, double dt);

typedef struct { uint8_t b[8]; } Name;
typedef struct { uint8_t b[16]; } Array;
/// The sound itself, kept alive by whoever still uses it.
typedef struct { void *live; atomic_int users; } Shared;
typedef struct { Shared *sound; } Stream;
typedef struct { Shared *sound; atomic_bool on; } Playback;

static GDExtensionInterfaceGetProcAddress get;
#define FIND(type, name) ((type)(void *)get(name))
static GDExtensionClassLibraryPtr library;
static Name stream_name, playback_name, stream_parent, playback_parent, empty_name;
static uint8_t empty_string[8];
static GDExtensionInterfaceStringNameNewWithLatin1Chars new_name;
static GDExtensionInterfaceClassdbConstructObject3 construct;
static GDExtensionInterfaceObjectSetInstance set_instance;
static GDExtensionInterfaceRefSetObject ref_set;
static GDExtensionInterfaceObjectMethodBindPtrcall object_call;
static GDExtensionMethodBindPtr let_go;
static GDExtensionInterfacePackedFloat64ArrayOperatorIndex at;
static GDExtensionInterfacePackedFloat64ArrayOperatorIndexConst at_const;
static GDExtensionPtrConstructor array_new;
static GDExtensionPtrDestructor array_free;
static GDExtensionPtrBuiltInMethod array_resize, array_size;
static GDExtensionVariantFromTypeConstructorFunc variant_from_array;
static GDExtensionTypeFromVariantConstructorFunc int_from, float_from, bool_from, array_from;

static Shared *share(Shared *s) { if (s) atomic_fetch_add(&s->users, 1); return s; }
static void leave(Shared *s) { if (s && atomic_fetch_sub(&s->users, 1) == 1) { cutup_sound_free(s->live); free(s); } }

// ---- the source
static GDExtensionObjectPtr make_stream(void *u, GDExtensionBool notify) {
	(void)u; (void)notify; GDExtensionObjectPtr o = construct(&stream_parent); set_instance(o, &stream_name, calloc(1, sizeof(Stream))); return o;
}
static void drop_stream(void *u, GDExtensionClassInstancePtr p) { (void)u; if (p) { leave(((Stream *)p)->sound); free(p); } }

typedef union { int64_t i; double f; const Array *a; } Arg;
typedef struct { const char *name; void (*run)(Stream *s, const Arg *a, Array *out); int n; GDExtensionVariantType types[5]; const char *names[5]; int gives; } Method;
static const double *numbers(const Array *a, int64_t *n) { *n = 0; array_size((void *)a, NULL, n, 0); return *n ? at_const(a, 0) : NULL; }
static void *live(Stream *s) { return s->sound ? s->sound->live : NULL; }

static void do_start(Stream *s, const Arg *a, Array *out) { (void)out; leave(s->sound); s->sound = calloc(1, sizeof(Shared)); s->sound->live = cutup_sound_new(a[0].f); atomic_store(&s->sound->users, 1); }
static void do_play(Stream *s, const Arg *a, Array *out) { (void)out; if (live(s)) cutup_sound_play(live(s), a[0].i, a[1].f, a[2].f, a[3].f, a[4].f); }
static void do_drive(Stream *s, const Arg *a, Array *out) { (void)out; int64_t n; const double *car = numbers(a[0].a, &n); if (live(s) && n) cutup_sound_drive(live(s), car, n, a[1].f, a[2].f, a[3].f); }
static void do_world(Stream *s, const Arg *a, Array *out) {
	(void)out; int64_t n, m, k; const double *me = numbers(a[0].a, &n), *sc = numbers(a[1].a, &m), *sl = numbers(a[2].a, &k);
	if (live(s) && n) cutup_sound_world(live(s), me, n, sc, m, sl, k);
}
static void do_siren(Stream *s, const Arg *a, Array *out) { (void)out; if (live(s)) cutup_sound_siren(live(s), a[0].i != 0, a[1].f, a[2].f); }
static void do_render(Stream *s, const Arg *a, Array *out) {
	int64_t n = a[0].i * 2, err; if (!live(s) || n <= 0 || n > 1 << 24) return;
	const void *args[] = { &n }; array_resize(out, args, &err, 1); float *f = malloc(n * sizeof(float)); cutup_sound_mix(live(s), f, a[0].i);
	double *d = at(out, 0); for (int64_t i = 0; i < n; i++) d[i] = f[i]; free(f);
}
#define I GDEXTENSION_VARIANT_TYPE_INT
#define F GDEXTENSION_VARIANT_TYPE_FLOAT
#define B GDEXTENSION_VARIANT_TYPE_BOOL
#define A GDEXTENSION_VARIANT_TYPE_PACKED_FLOAT64_ARRAY
static const Method METHODS[] = {
	{ "start", do_start, 1, { F }, { "rate" }, 0 },
	{ "play", do_play, 5, { I, F, F, F, F }, { "kind", "amount", "pan", "tone", "length" }, 0 },
	{ "drive", do_drive, 4, { A, F, F, F }, { "car", "volume", "seconds", "wet" }, 0 },
	{ "world", do_world, 3, { A, A, A }, { "me", "scrapes", "sliding" }, 0 },
	{ "siren", do_siren, 3, { B, F, F }, { "on", "volume", "seconds" }, 0 },
	{ "render", do_render, 1, { I }, { "count" }, 1 },
};
/// from scripts that know the types
static void call_ptr(void *u, void *p, const GDExtensionConstTypePtr *a, void *r) {
	const Method *m = u; Arg v[5];
	for (int i = 0; i < m->n; i++) switch (m->types[i]) { case I: v[i].i = *(const int64_t *)a[i]; break; case F: v[i].f = *(const double *)a[i]; break; case B: v[i].i = *(const uint8_t *)a[i]; break; default: v[i].a = a[i]; }
	m->run(p, v, r);
}
/// and from ones that do not
static void call_any(void *u, void *p, const GDExtensionConstVariantPtr *a, GDExtensionInt n, GDExtensionVariantPtr r, GDExtensionCallError *e) {
	const Method *m = u; Arg v[5]; Array held[5], out;
	if (n != m->n) { e->error = n < m->n ? GDEXTENSION_CALL_ERROR_TOO_FEW_ARGUMENTS : GDEXTENSION_CALL_ERROR_TOO_MANY_ARGUMENTS; e->expected = m->n; return; }
	for (int i = 0; i < m->n; i++) switch (m->types[i]) { case I: int_from(&v[i].i, (void *)a[i]); break; case F: float_from(&v[i].f, (void *)a[i]); break; case B: { uint8_t b = 0; bool_from(&b, (void *)a[i]); v[i].i = b; break; } default: array_from(&held[i], (void *)a[i]); v[i].a = &held[i]; }
	if (m->gives) array_new(&out, NULL);
	m->run(p, v, &out);
	if (m->gives) { variant_from_array(r, &out); array_free(&out); }
	for (int i = 0; i < m->n; i++) if (m->types[i] == A) array_free(&held[i]);
}

// ---- what the sound thread talks to
static GDExtensionObjectPtr make_playback_for(Shared *s) {
	GDExtensionObjectPtr o = construct(&playback_parent); Playback *p = calloc(1, sizeof(Playback)); p->sound = share(s); set_instance(o, &playback_name, p); return o;
}
static GDExtensionObjectPtr make_playback(void *u, GDExtensionBool notify) { (void)u; (void)notify; return make_playback_for(NULL); }
static void drop_playback(void *u, GDExtensionClassInstancePtr p) { (void)u; if (p) { leave(((Playback *)p)->sound); free(p); } }

static void v_instantiate(void *p, const GDExtensionConstTypePtr *a, void *r) {
	(void)a; GDExtensionObjectPtr o = make_playback_for(((Stream *)p)->sound); ref_set(r, o);
	uint8_t last; if (let_go) object_call(let_go, o, NULL, &last); // a new object counts its maker as an owner: from here on only the engine owns it
}
static void v_yes(void *p, const GDExtensionConstTypePtr *a, void *r) { (void)p; (void)a; *(uint8_t *)r = 1; }
static void v_zero(void *p, const GDExtensionConstTypePtr *a, void *r) { (void)p; (void)a; memset(r, 0, 8); }
static void v_start(void *p, const GDExtensionConstTypePtr *a, void *r) { (void)a; (void)r; atomic_store(&((Playback *)p)->on, 1); }
static void v_stop(void *p, const GDExtensionConstTypePtr *a, void *r) { (void)a; (void)r; atomic_store(&((Playback *)p)->on, 0); }
static void v_playing(void *p, const GDExtensionConstTypePtr *a, void *r) { (void)a; *(uint8_t *)r = atomic_load(&((Playback *)p)->on); }
static void v_mix(void *p, const GDExtensionConstTypePtr *a, void *r) {
	Playback *b = p; float *out = *(float *const *)a[0]; int64_t n = *(const int64_t *)a[2];
	if (b->sound && atomic_load(&b->on)) cutup_sound_mix(b->sound->live, out, n); else memset(out, 0, n * 2 * sizeof(float));
	*(int64_t *)r = n;
}
typedef struct { const char *name; GDExtensionClassCallVirtual run; Name own; } Virtual;
static Virtual of_stream[] = { { "_instantiate_playback", v_instantiate, { { 0 } } }, { "_is_monophonic", v_yes, { { 0 } } }, { "_get_length", v_zero, { { 0 } } } };
static Virtual of_playback[] = { { "_start", v_start, { { 0 } } }, { "_stop", v_stop, { { 0 } } }, { "_is_playing", v_playing, { { 0 } } }, { "_get_loop_count", v_zero, { { 0 } } }, { "_get_playback_position", v_zero, { { 0 } } }, { "_mix", v_mix, { { 0 } } } };
static GDExtensionClassCallVirtual look(Virtual *v, int n, const void *name) { for (int i = 0; i < n; i++) if (!memcmp(&v[i].own, name, sizeof(Name))) return v[i].run; return NULL; }
static GDExtensionClassCallVirtual stream_virtual(void *u, GDExtensionConstStringNamePtr n, uint32_t h) { (void)u; (void)h; return look(of_stream, sizeof of_stream / sizeof *of_stream, n); }
static GDExtensionClassCallVirtual playback_virtual(void *u, GDExtensionConstStringNamePtr n, uint32_t h) { (void)u; (void)h; return look(of_playback, sizeof of_playback / sizeof *of_playback, n); }

static void begin(void *u, GDExtensionInitializationLevel level) {
	(void)u; if (level != GDEXTENSION_INITIALIZATION_SCENE) return;
	new_name = FIND(GDExtensionInterfaceStringNameNewWithLatin1Chars, "string_name_new_with_latin1_chars");
	construct = FIND(GDExtensionInterfaceClassdbConstructObject3, "classdb_construct_object3");
	set_instance = FIND(GDExtensionInterfaceObjectSetInstance, "object_set_instance");
	ref_set = FIND(GDExtensionInterfaceRefSetObject, "ref_set_object");
	object_call = FIND(GDExtensionInterfaceObjectMethodBindPtrcall, "object_method_bind_ptrcall");
	Name counted, unreference; new_name(&counted, "RefCounted", 0); new_name(&unreference, "unreference", 0); let_go = FIND(GDExtensionInterfaceClassdbGetMethodBind, "classdb_get_method_bind")(&counted, &unreference, 2240911060);
	at = FIND(GDExtensionInterfacePackedFloat64ArrayOperatorIndex, "packed_float64_array_operator_index");
	at_const = FIND(GDExtensionInterfacePackedFloat64ArrayOperatorIndexConst, "packed_float64_array_operator_index_const");
	array_new = FIND(GDExtensionInterfaceVariantGetPtrConstructor, "variant_get_ptr_constructor")(A, 0);
	array_free = FIND(GDExtensionInterfaceVariantGetPtrDestructor, "variant_get_ptr_destructor")(A);
	variant_from_array = FIND(GDExtensionInterfaceGetVariantFromTypeConstructor, "get_variant_from_type_constructor")(A);
	GDExtensionInterfaceGetVariantToTypeConstructor to = FIND(GDExtensionInterfaceGetVariantToTypeConstructor, "get_variant_to_type_constructor");
	int_from = to(I); float_from = to(F); bool_from = to(B); array_from = to(A);
	Name n; GDExtensionInterfaceVariantGetPtrBuiltinMethod built = FIND(GDExtensionInterfaceVariantGetPtrBuiltinMethod, "variant_get_ptr_builtin_method");
	new_name(&n, "resize", 0); array_resize = built(A, &n, 848867239);
	new_name(&n, "size", 0); array_size = built(A, &n, 3173160232);
	FIND(GDExtensionInterfaceStringNewWithLatin1Chars, "string_new_with_latin1_chars")(empty_string, "");
	new_name(&stream_name, "CutupSound", 0); new_name(&playback_name, "CutupSoundPlayback", 0); new_name(&stream_parent, "AudioStream", 0); new_name(&playback_parent, "AudioStreamPlayback", 0); new_name(&empty_name, "", 0);
	for (size_t i = 0; i < sizeof of_stream / sizeof *of_stream; i++) new_name(&of_stream[i].own, of_stream[i].name, 0);
	for (size_t i = 0; i < sizeof of_playback / sizeof *of_playback; i++) new_name(&of_playback[i].own, of_playback[i].name, 0);
	GDExtensionInterfaceClassdbRegisterExtensionClass6 add = FIND(GDExtensionInterfaceClassdbRegisterExtensionClass6, "classdb_register_extension_class6");
	GDExtensionClassCreationInfo6 s = { .is_exposed = 1, .create_instance_func = make_stream, .free_instance_func = drop_stream, .get_virtual_func = stream_virtual }, p = { .is_exposed = 1, .create_instance_func = make_playback, .free_instance_func = drop_playback, .get_virtual_func = playback_virtual };
	add(library, &playback_name, &playback_parent, &p); add(library, &stream_name, &stream_parent, &s);
	GDExtensionInterfaceClassdbRegisterExtensionClassMethod method = FIND(GDExtensionInterfaceClassdbRegisterExtensionClassMethod, "classdb_register_extension_class_method");
	for (size_t k = 0; k < sizeof METHODS / sizeof *METHODS; k++) {
		const Method *m = &METHODS[k]; Name own, arg[5]; GDExtensionPropertyInfo info[5], back = { A, &empty_name, &empty_name, 0, empty_string, 6 }; GDExtensionClassMethodArgumentMetadata meta[5] = { 0 };
		new_name(&own, m->name, 0);
		for (int i = 0; i < m->n; i++) { new_name(&arg[i], m->names[i], 0); info[i] = (GDExtensionPropertyInfo){ m->types[i], &arg[i], &empty_name, 0, empty_string, 6 }; }
		GDExtensionClassMethodInfo c = { .name = &own, .method_userdata = (void *)m, .call_func = call_any, .ptrcall_func = call_ptr, .method_flags = GDEXTENSION_METHOD_FLAGS_DEFAULT, .has_return_value = m->gives, .return_value_info = m->gives ? &back : NULL, .argument_count = m->n, .arguments_info = info, .arguments_metadata = meta };
		method(library, &stream_name, &c);
	}
}
static void end(void *u, GDExtensionInitializationLevel level) {
	(void)u; if (level != GDEXTENSION_INITIALIZATION_SCENE) return;
	GDExtensionInterfaceClassdbUnregisterExtensionClass gone = FIND(GDExtensionInterfaceClassdbUnregisterExtensionClass, "classdb_unregister_extension_class"); gone(library, &stream_name); gone(library, &playback_name);
}
__attribute__((visibility("default"))) GDExtensionBool cutup_sound_init(GDExtensionInterfaceGetProcAddress p_get, GDExtensionClassLibraryPtr p_library, GDExtensionInitialization *r) {
	get = p_get; library = p_library; r->minimum_initialization_level = GDEXTENSION_INITIALIZATION_SCENE; r->userdata = NULL; r->initialize = begin; r->deinitialize = end; return 1;
}
