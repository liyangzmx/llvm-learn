#include <limits.h>
#include <stdio.h>

_Static_assert(INT_MAX == 2147483647 && INT_MIN == -2147483647 - 1, "32-bit int required");

int last_c(int limit);
int last(int limit);  /* Defined in last.ll */

static int check(int limit) {
    int expected = limit <= 1 ? 0 : limit - 1;
    int from_c = last_c(limit);
    int from_ir = last(limit);
    if (from_c == expected && from_ir == expected)
        return 0;
    fprintf(stderr, "limit=%d expected=%d C=%d IR=%d\n",
            limit, expected, from_c, from_ir);
    return 1;
}

int main(void) {
    if (check(INT_MIN)) return 1;
    for (int limit = -8; limit <= 512; ++limit)
        if (check(limit)) return 1;
    puts("last: C and IR agree with the expected result on 522 inputs");
    return 0;
}
