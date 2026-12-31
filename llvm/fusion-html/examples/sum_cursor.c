// Same domain as sumPositive. With n == 0, a may be null.
int sumCursor(int a[], int n) {
    int *p = a;
    int left = n;
    int sum = 0;
    while (left > 0) {
        int v = *p;
        if (v > 0)
            sum += v;
        ++p;
        --left;
    }
    return sum;
}
