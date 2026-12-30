#include <assert.h>
#include <limits.h>
#include <stdio.h>
int sumPositive(int [], int);
int main(void) {
    int sample[] = {3, -2, 0, 5};
    assert(sumPositive(sample, 4) == 8);
    assert(sumPositive(NULL, 0) == 0);
    int limits[] = {INT_MIN, 0, INT_MAX};
    assert(sumPositive(limits, 3) == INT_MAX);
    int a[6], cases = 0, end = 1;
    for (int n = 0; n <= 6; ++n, end *= 5)
        for (int code = 0; code < end; ++code) {
            int expected = 0, v = code;
            for (int i = 0; i < n; ++i, v /= 5) {
                a[i] = v % 5 - 2;
                expected += (a[i] + (a[i] < 0 ? -a[i] : a[i])) / 2;
            }
            assert(sumPositive(a, n) == expected);
            ++cases;
        }
    printf("sum = %d, %d exhaustive + 3 fixed cases passed\n",
           sumPositive(sample, 4), cases);
}
