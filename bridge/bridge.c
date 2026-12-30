// Lets the game engine call the driving code (sim/src/game.rs). One class, CutupDrive:
//   start(which car, road seed, first piece or -1)   swap(which car)   set_number(what, value)   list(what) -> 32 bit numbers
//   frame(numbers in) -> numbers out        road(first metre, step, how many) -> x, z, heading, half width each
#include "gdextension_interface.h"
#include <stdlib.h>
#include <string.h>

enum { OUT = 88 };
void *cutup_new(int64_t which, int64_t seed, int64_t first);
void cutup_set(void *g, int64_t what, double value);
void *cutup_keep(void);
void cutup_unkeep(void *keep);
int64_t cutup_list(void *g, void *keep, int64_t what);
void cutup_take(const void *keep, float *out, int64_t n);
void cutup_free(void *g);
void cutup_swap(void *g, int64_t which);
int64_t cutup_frame(void *g, const double *in, int64_t n_in, double *out, int64_t n_out);
void cutup_road(void *g, double s, double step, double *out, int64_t n);

typedef struct { uint8_t b[8]; } Name;
typedef struct { uint8_t b[16]; } Array;
typedef struct { void *game, *keep; } Drive;

static GDExtensionClassLibraryPtr library;
static Name class_name, parent_name, empty_name;
static uint8_t empty_string[8];
static GDExtensionInterfaceStringNameNewWithLatin1Chars new_name;
static GDExtensionInterfaceClassdbConstructObject3 construct;
static GDExtensionInterfaceObjectSetInstance set_instance;
static GDExtensionInterfacePackedFloat64ArrayOperatorIndex at;
static GDExtensionInterfacePackedFloat64ArrayOperatorIndexConst at_const;
static GDExtensionInterfacePackedFloat32ArrayOperatorIndex at32;
static GDExtensionPtrConstructor array_new, array_new32;
static GDExtensionPtrDestructor array_free, array_free32;
static GDExtensionPtrBuiltInMethod array_resize, array_size, array_resize32;
static GDExtensionVariantFromTypeConstructorFunc variant_from_array, variant_from_array32;
static GDExtensionTypeFromVariantConstructorFunc int_from, float_from, array_from;

static GDExtensionObjectPtr make(void *data, GDExtensionBool notify) {
	(void)data; (void)notify;
	GDExtensionObjectPtr o = construct(&parent_name);
	set_instance(o, &class_name, calloc(1, sizeof(Drive)));
	return o;
}
static void drop(void *data, GDExtensionClassInstancePtr p) {
	(void)data;
	if (p) { cutup_free(((Drive *)p)->game); cutup_unkeep(((Drive *)p)->keep); free(p); }
}

static int64_t size_of(const Array *a) { int64_t n = 0; array_size((void *)a, NULL, &n, 0); return n; }
static void resize(Array *a, int64_t n) { int64_t err; const void *args[] = { &n }; array_resize(a, args, &err, 1); }

static void do_start(Drive *d, int64_t which, int64_t seed, int64_t first) { cutup_free(d->game); d->game = cutup_new(which, seed, first); if (!d->keep) d->keep = cutup_keep(); }
static void do_list(Drive *d, int64_t what, Array *out) {
	if (!d->game) return;
	int64_t n = cutup_list(d->game, d->keep, what), err; const void *args[] = { &n };
	array_resize32(out, args, &err, 1);
	if (n > 0) cutup_take(d->keep, at32(out, 0), n);
}
static void do_frame(Drive *d, const Array *in, Array *out) {
	int64_t n = size_of(in);
	if (!d->game || n == 0) return;
	resize(out, OUT);
	if (!cutup_frame(d->game, at_const(in, 0), n, at(out, 0), OUT)) resize(out, 0);
}
static void do_road(Drive *d, double s, double step, int64_t n, Array *out) {
	if (!d->game || n <= 0 || n > 100000) return;
	resize(out, n * 4);
	cutup_road(d->game, s, step, at(out, 0), n * 4);
}

// ---- called from scripts that know the types
static void start_ptr(void *u, void *p, const GDExtensionConstTypePtr *a, void *r) { (void)u; (void)r; do_start(p, *(const int64_t *)a[0], *(const int64_t *)a[1], *(const int64_t *)a[2]); }
static void set_ptr(void *u, void *p, const GDExtensionConstTypePtr *a, void *r) { (void)u; (void)r; Drive *d = p; if (d->game) cutup_set(d->game, *(const int64_t *)a[0], *(const double *)a[1]); }
static void list_ptr(void *u, void *p, const GDExtensionConstTypePtr *a, void *r) { (void)u; do_list(p, *(const int64_t *)a[0], r); }
static void swap_ptr(void *u, void *p, const GDExtensionConstTypePtr *a, void *r) { (void)u; (void)r; Drive *d = p; if (d->game) cutup_swap(d->game, *(const int64_t *)a[0]); }
static void frame_ptr(void *u, void *p, const GDExtensionConstTypePtr *a, void *r) { (void)u; do_frame(p, a[0], r); }
static void road_ptr(void *u, void *p, const GDExtensionConstTypePtr *a, void *r) { (void)u; do_road(p, *(const double *)a[0], *(const double *)a[1], *(const int64_t *)a[2], r); }

// ---- and from ones that do not
static int enough(GDExtensionInt n, int want, GDExtensionCallError *e) {
	if (n == want) return 1;
	e->error = n < want ? GDEXTENSION_CALL_ERROR_TOO_FEW_ARGUMENTS : GDEXTENSION_CALL_ERROR_TOO_MANY_ARGUMENTS;
	e->expected = want;
	return 0;
}
static int64_t whole(GDExtensionConstVariantPtr v) { int64_t x = 0; int_from(&x, (void *)v); return x; }
static double number(GDExtensionConstVariantPtr v) { double x = 0; float_from(&x, (void *)v); return x; }
static void start_call(void *u, void *p, const GDExtensionConstVariantPtr *a, GDExtensionInt n, GDExtensionVariantPtr r, GDExtensionCallError *e) {
	(void)u; (void)r; if (enough(n, 3, e)) do_start(p, whole(a[0]), whole(a[1]), whole(a[2]));
}
static void set_call(void *u, void *p, const GDExtensionConstVariantPtr *a, GDExtensionInt n, GDExtensionVariantPtr r, GDExtensionCallError *e) {
	(void)u; (void)r; Drive *d = p; if (enough(n, 2, e) && d->game) cutup_set(d->game, whole(a[0]), number(a[1]));
}
static void list_call(void *u, void *p, const GDExtensionConstVariantPtr *a, GDExtensionInt n, GDExtensionVariantPtr r, GDExtensionCallError *e) {
	(void)u; if (!enough(n, 1, e)) return;
	Array out; array_new32(&out, NULL);
	do_list(p, whole(a[0]), &out); variant_from_array32(r, &out); array_free32(&out);
}
static void swap_call(void *u, void *p, const GDExtensionConstVariantPtr *a, GDExtensionInt n, GDExtensionVariantPtr r, GDExtensionCallError *e) {
	(void)u; (void)r; Drive *d = p; if (enough(n, 1, e) && d->game) cutup_swap(d->game, whole(a[0]));
}
static void frame_call(void *u, void *p, const GDExtensionConstVariantPtr *a, GDExtensionInt n, GDExtensionVariantPtr r, GDExtensionCallError *e) {
	(void)u; if (!enough(n, 1, e)) return;
	Array in, out; array_from(&in, (void *)a[0]); array_new(&out, NULL);
	do_frame(p, &in, &out); variant_from_array(r, &out); array_free(&in); array_free(&out);
}
static void road_call(void *u, void *p, const GDExtensionConstVariantPtr *a, GDExtensionInt n, GDExtensionVariantPtr r, GDExtensionCallError *e) {
	(void)u; if (!enough(n, 3, e)) return;
	Array out; array_new(&out, NULL);
	do_road(p, number(a[0]), number(a[1]), whole(a[2]), &out); variant_from_array(r, &out); array_free(&out);
}

enum { A64 = GDEXTENSION_VARIANT_TYPE_PACKED_FLOAT64_ARRAY, A32 = GDEXTENSION_VARIANT_TYPE_PACKED_FLOAT32_ARRAY };
static GDExtensionInterfaceClassdbRegisterExtensionClassMethod add_method;
static void method(const char *name, GDExtensionClassMethodCall call, GDExtensionClassMethodPtrCall ptr, int gives, int n, const GDExtensionVariantType *types, const char *const *names) {
	Name own, arg[4]; GDExtensionPropertyInfo info[4], back = { gives ? (GDExtensionVariantType)gives : A64, &empty_name, &empty_name, 0, empty_string, 6 };
	GDExtensionClassMethodArgumentMetadata meta[4] = { 0 };
	new_name(&own, name, 0);
	for (int i = 0; i < n; i++) {
		new_name(&arg[i], names[i], 0);
		info[i] = (GDExtensionPropertyInfo){ types[i], &arg[i], &empty_name, 0, empty_string, 6 };
	}
	GDExtensionClassMethodInfo m = { .name = &own, .call_func = call, .ptrcall_func = ptr, .method_flags = GDEXTENSION_METHOD_FLAGS_DEFAULT, .has_return_value = gives != 0,
		.return_value_info = gives ? &back : NULL, .argument_count = n, .arguments_info = info, .arguments_metadata = meta };
	add_method(library, &class_name, &m);
}

static GDExtensionInterfaceGetProcAddress get;
#define FIND(type, name) ((type)(void *)get(name))

static void begin(void *u, GDExtensionInitializationLevel level) {
	(void)u;
	if (level != GDEXTENSION_INITIALIZATION_SCENE) return;
	const GDExtensionVariantType A = GDEXTENSION_VARIANT_TYPE_PACKED_FLOAT64_ARRAY, I = GDEXTENSION_VARIANT_TYPE_INT, F = GDEXTENSION_VARIANT_TYPE_FLOAT;
	new_name = FIND(GDExtensionInterfaceStringNameNewWithLatin1Chars, "string_name_new_with_latin1_chars");
	construct = FIND(GDExtensionInterfaceClassdbConstructObject3, "classdb_construct_object3");
	set_instance = FIND(GDExtensionInterfaceObjectSetInstance, "object_set_instance");
	at = FIND(GDExtensionInterfacePackedFloat64ArrayOperatorIndex, "packed_float64_array_operator_index");
	at_const = FIND(GDExtensionInterfacePackedFloat64ArrayOperatorIndexConst, "packed_float64_array_operator_index_const");
	array_new = FIND(GDExtensionInterfaceVariantGetPtrConstructor, "variant_get_ptr_constructor")(A, 0);
	array_free = FIND(GDExtensionInterfaceVariantGetPtrDestructor, "variant_get_ptr_destructor")(A);
	variant_from_array = FIND(GDExtensionInterfaceGetVariantFromTypeConstructor, "get_variant_from_type_constructor")(A);
	at32 = FIND(GDExtensionInterfacePackedFloat32ArrayOperatorIndex, "packed_float32_array_operator_index");
	array_new32 = FIND(GDExtensionInterfaceVariantGetPtrConstructor, "variant_get_ptr_constructor")(A32, 0);
	array_free32 = FIND(GDExtensionInterfaceVariantGetPtrDestructor, "variant_get_ptr_destructor")(A32);
	variant_from_array32 = FIND(GDExtensionInterfaceGetVariantFromTypeConstructor, "get_variant_from_type_constructor")(A32);
	GDExtensionInterfaceGetVariantToTypeConstructor to = FIND(GDExtensionInterfaceGetVariantToTypeConstructor, "get_variant_to_type_constructor");
	int_from = to(I); float_from = to(F); array_from = to(A);
	Name n; GDExtensionInterfaceVariantGetPtrBuiltinMethod built = FIND(GDExtensionInterfaceVariantGetPtrBuiltinMethod, "variant_get_ptr_builtin_method");
	new_name(&n, "resize", 0); array_resize = built(A, &n, 848867239); array_resize32 = built(A32, &n, 848867239);
	new_name(&n, "size", 0); array_size = built(A, &n, 3173160232);
	add_method = FIND(GDExtensionInterfaceClassdbRegisterExtensionClassMethod, "classdb_register_extension_class_method");
	FIND(GDExtensionInterfaceStringNewWithLatin1Chars, "string_new_with_latin1_chars")(empty_string, "");
	new_name(&class_name, "CutupDrive", 0); new_name(&parent_name, "RefCounted", 0); new_name(&empty_name, "", 0);
	GDExtensionClassCreationInfo6 c = { .is_exposed = 1, .create_instance_func = make, .free_instance_func = drop };
	FIND(GDExtensionInterfaceClassdbRegisterExtensionClass6, "classdb_register_extension_class6")(library, &class_name, &parent_name, &c);
	method("start", start_call, start_ptr, 0, 3, (GDExtensionVariantType[]){ I, I, I }, (const char *[]){ "which", "seed", "first" });
	method("set_number", set_call, set_ptr, 0, 2, (GDExtensionVariantType[]){ I, F }, (const char *[]){ "what", "value" });
	method("list", list_call, list_ptr, A32, 1, (GDExtensionVariantType[]){ I }, (const char *[]){ "what" });
	method("swap", swap_call, swap_ptr, 0, 1, (GDExtensionVariantType[]){ I }, (const char *[]){ "which" });
	method("frame", frame_call, frame_ptr, A64, 1, (GDExtensionVariantType[]){ A }, (const char *[]){ "input" });
	method("road", road_call, road_ptr, A64, 3, (GDExtensionVariantType[]){ F, F, I }, (const char *[]){ "from", "step", "count" });
}
static void end(void *u, GDExtensionInitializationLevel level) {
	(void)u;
	if (level == GDEXTENSION_INITIALIZATION_SCENE) ((GDExtensionInterfaceClassdbUnregisterExtensionClass)(void *)get("classdb_unregister_extension_class"))(library, &class_name);
}

__attribute__((visibility("default"))) GDExtensionBool cutup_init(GDExtensionInterfaceGetProcAddress p_get, GDExtensionClassLibraryPtr p_library, GDExtensionInitialization *r) {
	get = p_get; library = p_library;
	r->minimum_initialization_level = GDEXTENSION_INITIALIZATION_SCENE;
	r->userdata = NULL; r->initialize = begin; r->deinitialize = end;
	return 1;
}
